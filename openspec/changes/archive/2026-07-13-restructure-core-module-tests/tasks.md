## 1. Move files into src/core/

- [x] 1.1 `git mv src/fetcher.ts src/core/fetcher.ts`
- [x] 1.2 `git mv src/parser.ts src/core/parser.ts` and `git mv src/parser.test.ts src/core/parser.test.ts`
- [x] 1.3 `git mv src/pool.ts src/core/pool.ts`
- [x] 1.4 `git mv src/storage.ts src/core/storage.ts`
- [x] 1.5 `git mv src/crawler.ts src/core/crawler.ts` and `git mv src/crawler.test.ts src/core/crawler.test.ts`

## 2. Fix import paths

- [x] 2.1 Inside moved files (`core/*.ts`): update relative imports of `../config` (was `./config`) and cross-references among themselves (still `./fetcher`, `./parser`, etc. — unchanged, all siblings within `core/`)
- [x] 2.2 `src/pipeline.ts`: update imports of `fetcher`, `parser`, `pool`, `storage`, exporters to `./core/...`
- [x] 2.3 `src/commands/scrape.ts`, `src/commands/crawl.ts`: update any direct imports of moved modules (e.g. `Storage`) to `../core/storage`
- [x] 2.4 `src/index.ts`: update any direct imports if present
- [x] 2.5 `src/exporters/markdown.ts` and its test: update import of `Article` type from `../core/parser`

## 3. New tests

- [x] 3.1 `src/core/fetcher.test.ts`: success on first attempt, success after transient failure, all retries exhausted throws `FetchError` with `cause`, timeout aborts and is treated as a failed attempt (mock `globalThis.fetch`, restore after each test, keep `maxRetries`/`timeoutMs` small)
- [x] 3.2 `src/core/pool.test.ts`: concurrency never exceeds configured limit (tracked via a shared counter + artificial delay), concurrency > items.length runs exactly items.length workers, empty items array resolves without calling handler, handler throw causes `runPool` to reject
- [x] 3.3 `src/core/storage.test.ts`: `saveArticle` appends JSONL + `isVisited` becomes true, `saveFailed` appends JSONL with `url`/`reason`/`failedAt`, resume across two `Storage` instances sharing a `visitedFile` (use a disposable `output/test-storage/` dir, cleaned up in `finally`, matching the existing pattern in `markdown.test.ts`/`pipeline.test.ts`)

## 4. Docs

- [x] 4.1 `README.md`: update the "Struktur" tree to show `src/core/`

## 5. Verify

- [x] 5.1 `bun run lint` clean
- [x] 5.2 `bun test` passing (all existing + 3 new test files)
- [x] 5.3 `bun run build` succeeds
- [x] 5.4 `git status` shows only the expected moves/edits (no accidental duplicate files left behind at old paths)
