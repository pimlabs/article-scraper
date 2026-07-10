## 1. pipeline.ts — injectable reporting

- [x] 1.1 Add optional `onProgress?(done: number, failed: number, total: number)` and `onError?(url: string, reason: string)` params to `processUrls`, both default no-op
- [x] 1.2 Replace the `console.error` call on per-URL failure with an `onError` invocation
- [x] 1.3 Replace `process.stdout.write` progress line and the final `console.log` summary with `onProgress` invocations (pass done/failed/total; let caller format the line)
- [x] 1.4 Confirm no `console.*`/`process.stdout.write` calls remain in `pipeline.ts`

## 2. commands/scrape.ts — split pure resolver from CLI shell

- [x] 2.1 Extract `resolveScrapeRun(urlsPath: string, concurrencyOverride?: number): Promise<{ config: ScraperConfig; urls: string[]; storage: Storage }>` containing the existing config-load/urls-load/visited-filter logic, with no `console.*` calls
- [x] 2.2 Rewrite `runScrapeCommand(argv)` to: parse argv via `parseArgs`, call `resolveScrapeRun`, print the existing "Total URL / Concurrency" summary lines, then call `processUrls` passing console-backed `onProgress`/`onError` callbacks that reproduce the current stdout format exactly
- [x] 2.3 Confirm `runScrapeCommand`'s printed output and written files are byte-for-byte unchanged for an existing `urls.txt` run

## 3. Verification

- [x] 3.1 Run `bun run lint` and `bun test`
- [x] 3.2 Manually run `bun run src/index.ts scrape urls.txt -c 5` (or equivalent) and confirm progress line, summary line, and `output/*.jsonl`/`output/visited.json` match pre-refactor behavior
- [x] 3.3 Add/adjust unit tests exercising `resolveScrapeRun` directly (no argv) and `processUrls` with custom `onProgress`/`onError` callbacks (no console capture needed)
