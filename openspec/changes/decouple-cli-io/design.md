## Context

`processUrls` (pipeline.ts) and `runScrapeCommand` (commands/scrape.ts) are the
only two modules in the codebase that mix core orchestration with CLI-only
side effects (`console.*`, `process.stdout.write`, manual argv parsing). Every
other module (fetcher/parser/storage/config/pool/exporters) already follows
module-first shape: typed input, return value or thrown error, no direct
process I/O. CLAUDE.md states each module should be importable standalone
(e.g. for a future MCP tool wrapper) — these two modules currently break that.

## Goals / Non-Goals

**Goals:**
- Make `processUrls`'s progress/error reporting observable via return value
  or injected callback instead of hardcoded console writes, so it can be
  unit-tested without capturing stdout and reused by a non-CLI caller.
- Make `commands/scrape.ts` separate "what to run" (pure, typed) from "how to
  report it to a terminal" (CLI-only).
- Zero behavior change for the existing `bun run src/index.ts scrape` flow —
  same stdout output, same files written.

**Non-Goals:**
- Not changing `fetchWithRetry`/`parseArticle`/`Storage`/`runPool` — already
  module-first.
- Not adding a logging framework or structured logger — callbacks are enough
  for this codebase's size.
- Not changing CLI argument syntax or output file formats.

## Decisions

- **Callback params over return-value accumulation for `processUrls`**:
  `processUrls` streams progress per-URL as work completes (needed for the
  live `\rProgress: x/y` line). A single returned summary object only fits at
  the very end. Chosen: two optional params, `onProgress?(done, failed,
  total)` and `onError?(url, reason)`, both default no-op. Alternative
  considered — return `{ done, failed }` summary only — rejected because it
  drops live progress reporting, which the current CLI output needs.
- **`resolveScrapeRun` returns `{ config, urls, storage }` synchronously
  awaited**: keeps `runScrapeCommand` a thin shell — parse argv, call
  `resolveScrapeRun`, print the "Total URL / Concurrency" lines, wire console
  callbacks, call `processUrls`. `resolveScrapeRun` takes typed params
  (`urlsPath: string`, `concurrencyOverride?: number`) instead of raw
  `argv: string[]`, so it can be called from anywhere without going through
  `parseArgs`.
- **No new error types or config shape changes** — this is a call-signature
  refactor only, not a behavior change.

## Risks / Trade-offs

- [Risk] Callback signature drift if a second command besides `scrape` later
  reuses `processUrls` with different reporting needs → Mitigation: keep the
  callback signatures minimal (primitives only, no console-formatting logic
  passed in) so any caller can adapt them.
- [Risk] Splitting `runScrapeCommand` adds one more exported function surface
  → Mitigation: keep `resolveScrapeRun` in the same file, not a new module;
  this is a function split, not a new file.
