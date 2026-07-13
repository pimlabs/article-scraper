## Context

`src/` currently has `commands/` (CLI subcommand handlers) and `exporters/` (output writers) as folders, but the actual scraping engine (`fetcher.ts`, `parser.ts`, `pool.ts`, `storage.ts`, `crawler.ts`) sits flat at `src/` root alongside `index.ts`/`pipeline.ts`/`config.ts` — an inconsistent split that gets harder to scan as the project grows (already at 11 root files). Separately, `fetcher.ts`/`pool.ts`/`storage.ts` have zero test coverage — only `parser.ts` and `crawler.ts` (the two most recently added engine modules) got tests, seemingly by accident of when they were written rather than a deliberate coverage decision.

## Goals / Non-Goals

**Goals:**
- Group the domain engine into `src/core/`, physically matching the "importable standalone for a future MCP tool" goal already stated in CLAUDE.md/README — a future MCP wrapper imports from `core/` + `exporters/` directly, never touching `commands/`.
- Zero behavior change — this is file moves + import path fixes + new tests, not a logic rewrite.
- Close the test coverage gap on `fetcher.ts`/`pool.ts`/`storage.ts` with the same rigor already applied to `parser.ts`/`crawler.ts` (happy path + edge cases, per user's explicit "full" scope choice over "minimal").

**Non-Goals:**
- Not touching root-level project files (`tsconfig.json`, `biome.json`, `README.md`, etc.) — already idiomatic/convention-mandated locations, not part of the "campur aduk" complaint (confirmed with the user: the pain point is `src/`, not the repo root).
- Not moving `config.ts` or `pipeline.ts` into `core/` — both are cross-cutting glue (`config.ts` is imported by literally everything; `pipeline.ts` is the bridge between `commands/` and `core/`), not domain logic themselves.
- Not adding new fetcher/pool/storage features — tests exercise existing behavior only.

## Decisions

**1. `core/` contains exactly: `fetcher.ts`, `parser.ts` (+ test), `pool.ts` (+ new test), `storage.ts` (+ new test), `crawler.ts` (+ test).**
These five are the actual "scrape one thing" / "discover things to scrape" engine — no `console.*`, no argv parsing, no CLI awareness (already true for all five; `crawler.ts` was built clean from the start, and `parser.ts`/`fetcher.ts`/`pool.ts`/`storage.ts` predate the CLI restructure but were already side-effect-free aside from file I/O that's inherent to their job).

**2. `config.ts` and `pipeline.ts` stay at `src/` root.**
`config.ts` is imported by every layer (`commands/`, `core/`, `exporters/`) — nesting it under `core/` would make `commands/` and `exporters/` reach *into* `core/` for something that isn't domain logic, inverting the intended dependency direction (design precedent: `restructure-cli-subcommands` already established `pipeline.ts` shouldn't live inside a command module for the same reason). `pipeline.ts` orchestrates `core/` modules on behalf of `commands/` — it's glue, not engine.

**3. Import path updates are mechanical (relative path fixes only), done file-by-file alongside each move.**
No barrel file (`core/index.ts` re-exporting everything) — keeps import paths explicit (`from "../core/fetcher"` vs `from "../core/parser"`) and avoids a common footgun where a barrel file accidentally creates circular imports as `core/` grows. Consistent with the project's existing no-barrel-file convention (none exists today).

**4. Test design per module:**
- **`fetcher.test.ts`**: mock `globalThis.fetch` (same pattern as `pipeline.test.ts`), restore in `finally`. Cases: success returns text; non-ok HTTP status retries then throws `FetchError`; exhausает `maxRetries` then throws `FetchError` with `cause` set; timeout (short `config.timeoutMs`, a `fetch` mock that never resolves) aborts and eventually throws `FetchError`. Kept fast by using small `maxRetries`/`timeoutMs` in test configs — real backoff delays (`500 * 2^attempt`) are short enough at `maxRetries: 1-2` to not slow the suite meaningfully.
- **`pool.test.ts`**: concurrency-limit case tracks a running-count via a shared counter incremented/decremented inside the handler with an artificial `await` delay, asserting the peak concurrent count never exceeds the configured `concurrency`. Error-propagation case asserts a throwing handler causes `runPool` itself to reject (documents the existing contract — callers, like `pipeline.ts`, are responsible for catching per-item errors themselves). Empty-array case asserts the handler is never called and the promise resolves.
- **`storage.test.ts`**: uses a temp `output/test-storage/` config (same disposable-output-dir + `rm` cleanup pattern already used in `markdown.test.ts`/`pipeline.test.ts`). Cases: `saveArticle` appends JSONL + updates `isVisited`; `saveFailed` appends JSONL with `url`/`reason`/`failedAt`; resume flow — a second `Storage` instance pointed at the same `visitedFile`, after `init()`, reports the previously-saved URL as visited.

## Risks / Trade-offs

- **[Risk] Mechanical import-path updates across ~8 files could miss one, causing a build/type error.** Mitigation: `bun run lint` (type-aware via Biome) + `bun test` + `bun run build` all re-run as the final verify step — any missed import surfaces immediately as a hard error, not a silent bug.
- **[Trade-off] One more directory level for 5 files.** Accepted — matches the already-established `commands/`/`exporters/` pattern; the alternative (leaving `core/` un-grouped) is the exact inconsistency this change fixes.

## Migration Plan

None — internal reorganization only, no persisted data or CLI-observable behavior affected.
