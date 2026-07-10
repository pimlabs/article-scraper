## Why

`processUrls` (pipeline.ts) and `runScrapeCommand` (commands/scrape.ts) mix core
orchestration logic with CLI-only side effects (`console.log`/`console.error`/
`process.stdout.write`, manual argv parsing). Every other module
(fetcher/parser/storage/config/pool/exporters) is already module-first: typed
input, return/throw, no direct I/O — this is called out as an explicit goal in
CLAUDE.md ("Each module is designed to be imported standalone ... if this is
later wrapped as an MCP tool"). The two CAMPUR modules block that goal and
make progress/failure reporting untestable without capturing stdout.

## What Changes

- `pipeline.ts`: `processUrls` takes two new optional callback params
  (`onProgress`, `onError`), default no-op — no behavior change for existing
  callers that omit them. All direct `console.*`/`process.stdout.write` calls
  move out of `processUrls` into the callbacks.
- `commands/scrape.ts`: split `runScrapeCommand` into:
  - `resolveScrapeRun(urlsPath, concurrencyOverride)` — pure, returns
    `{ config, urls, storage }`, no console output.
  - `runScrapeCommand(argv)` — argv parsing + console output only, delegates
    to `resolveScrapeRun` and passes console-backed callbacks into
    `processUrls`.
- No change to CLI usage, output file formats, or scrape behavior — this is
  an internal refactor, not a new capability.

## Capabilities

### New Capabilities

- `pipeline-reporting`: `processUrls` exposes injectable, testable
  progress/error reporting (callbacks, default no-op) instead of hardcoded
  console output; `commands/scrape.ts` exposes a pure `resolveScrapeRun`
  function separate from argv parsing/console output.

### Modified Capabilities

(none — no requirement changes to `article-extraction` or `markdown-export`;
observable CLI behavior and output files stay identical)

## Impact

- Affected files: `src/pipeline.ts`, `src/commands/scrape.ts`.
- No dependency changes, no config/output-format changes.
- Existing tests for these files (if any) must still pass; new pure
  functions (`resolveScrapeRun`) become directly unit-testable.
