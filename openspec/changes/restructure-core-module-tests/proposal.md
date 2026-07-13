## Why

`src/` has 11 flat files mixing CLI entry, config, orchestration, and the domain engine (fetcher/parser/pool/storage/crawler) — while `commands/` and `exporters/` already got their own folders, the engine modules didn't, so the split feels inconsistent ("campur aduk"). Separately, `fetcher.ts`, `pool.ts`, and `storage.ts` have no tests at all — a real coverage gap surfaced while reviewing the structure (`parser.ts` and `crawler.ts` are the only tested engine modules).

## What Changes

- Move `fetcher.ts`, `parser.ts` (+ `parser.test.ts`), `pool.ts`, `storage.ts`, `crawler.ts` (+ `crawler.test.ts`) into `src/core/` — the domain engine, zero CLI coupling, importable standalone (matches the already-stated MCP-tool-wrapper goal in CLAUDE.md/README).
- `index.ts`, `pipeline.ts`, `config.ts` stay at `src/` root (entry + orchestration + config — the glue connecting `commands/`, `core/`, and `exporters/`).
- Update all import paths across `src/` accordingly (mechanical, no logic changes).
- Add missing test coverage: `src/core/fetcher.test.ts` (retry/backoff/timeout/`FetchError`), `src/core/pool.test.ts` (concurrency limit, error propagation, empty input), `src/core/storage.test.ts` (`saveArticle`/`saveFailed`/resume-dedup via `isVisited`).

## Capabilities

### New Capabilities
- `core-engine-contract`: formal, tested specification of `fetchWithRetry`/`runPool`/`Storage`'s existing behavior (retry/backoff/timeout, concurrency limiting, resume dedup) — the behavior itself isn't new, but it's never been written down as a requirement or covered by a test until now.

### Modified Capabilities
(none — no behavior change to any existing capability; `fetchWithRetry`/`runPool`/`Storage`'s public behavior is unchanged, only relocated and now formally specified/tested)

## Impact

- Affected files: every `src/*.ts` import statement referencing a moved module (`config.ts`, `pipeline.ts`, `commands/scrape.ts`, `commands/crawl.ts`, `exporters/markdown.ts`, `index.ts`, and the moved files' own relative imports of each other).
- New test files: `src/core/fetcher.test.ts`, `src/core/pool.test.ts`, `src/core/storage.test.ts`.
- `README.md`'s "Struktur" section needs updating to reflect the new tree.
- No dependency changes, no config/output-format changes, no CLI-observable behavior changes.
