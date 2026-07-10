## ADDED Requirements

### Requirement: processUrls accepts injectable progress/error reporting
`processUrls` SHALL accept two optional callback parameters,
`onProgress?(done: number, failed: number, total: number)` and
`onError?(url: string, reason: string)`, both defaulting to no-op when
omitted. `processUrls` SHALL NOT call `console.*` or
`process.stdout.write` directly — all terminal output SHALL be performed by
the caller-supplied callbacks.

#### Scenario: Caller omits callbacks
- **WHEN** `processUrls(urls, config, storage)` is called without
  `onProgress`/`onError`
- **THEN** the function completes without writing anything to stdout/stderr,
  and files are still written via `storage.saveArticle`/`storage.saveFailed`
  exactly as before

#### Scenario: Caller supplies callbacks
- **WHEN** `processUrls` is called with `onProgress` and `onError` callbacks
- **THEN** `onProgress` is invoked after each URL completes with the current
  `done`/`failed`/`total` counts, and `onError` is invoked once per failed
  URL with the URL and failure reason

### Requirement: scrape command exposes a pure run-resolution function
`commands/scrape.ts` SHALL export `resolveScrapeRun(urlsPath: string,
concurrencyOverride?: number)` that loads config, loads the URL list, filters
already-visited URLs via `Storage`, and returns `{ config, urls, storage }`
without parsing argv and without any `console.*` calls.

#### Scenario: resolveScrapeRun called directly
- **WHEN** `resolveScrapeRun("urls.txt", 5)` is called directly (not via CLI
  argv)
- **THEN** it returns `{ config, urls, storage }` reflecting the resolved
  concurrency override and the already-visited URLs filtered out, with no
  output written to stdout/stderr

### Requirement: runScrapeCommand behavior is unchanged for CLI callers
`runScrapeCommand(argv)` SHALL continue to parse argv the same way, print the
same "Total URL / Concurrency" summary lines, and produce the same
stdout progress output and output files as before this change.

#### Scenario: Existing CLI invocation
- **WHEN** `bun run src/index.ts scrape urls.txt -c 5` is run
- **THEN** the printed summary lines, live progress line, and contents of
  `output/articles.jsonl`/`output/failed.jsonl`/`output/visited.json` are
  identical to pre-refactor behavior
