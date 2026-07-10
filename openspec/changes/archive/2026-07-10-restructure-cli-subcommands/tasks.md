## 1. Shared pipeline extraction

- [x] 1.1 Create `src/pipeline.ts`, move `processUrls(urls: string[], config: ScraperConfig, storage: Storage): Promise<void>` out of `index.ts` verbatim (worker pool call, fetch/parse/save/export try-catch, progress line, done/failed counters, final summary log)

## 2. Scrape command

- [x] 2.1 Create `src/commands/scrape.ts` with `runScrapeCommand(argv: string[]): Promise<void>`
- [x] 2.2 Use `node:util`'s `parseArgs` for `-c`/`--concurrency` (string, optional) with `allowPositionals: true` for the urls-file (default `urls.txt`)
- [x] 2.3 Move `loadUrls`, `loadConfig` + concurrency-override merge, `Storage` init, visited-filter, and the `processUrls` call from the old `index.ts main()` into `runScrapeCommand`

## 3. Dispatcher

- [x] 3.1 Rewrite `src/index.ts`: read `process.argv[2]` as subcommand; `-h`/`--help` (or no argument) prints usage and exits (0 for help, 1 for missing); unknown subcommand prints error + usage, exits 1; `scrape` routes to `runScrapeCommand(process.argv.slice(3))`
- [x] 3.2 Usage text lists registered subcommands (`scrape` for now)

## 4. Config / package.json

- [x] 4.1 Update `package.json`'s `start` script to `bun run src/index.ts scrape`
- [x] 4.2 Update the `bun run src/index.ts urls.txt 5` example in `package.json`'s comments/scripts (if any) and `CLAUDE.md`'s Commands section to the new subcommand shape

## 5. Update add-listing-crawl (unimplemented, in-place edit)

- [x] 5.1 In `openspec/changes/add-listing-crawl/proposal.md` and `tasks.md`, replace the `argv[2] === "crawl"` positional-hack description with: new `src/commands/crawl.ts` (`runCrawlCommand(argv)`), routed from the dispatcher's `switch`, reusing `processUrls` from `src/pipeline.ts`

## 6. Tests

- [x] 6.1 Existing `src/parser.test.ts`/`src/exporters/markdown.test.ts` unaffected — verify they still pass (no import of `index.ts` internals)
- [x] 6.2 Manual verification of dispatcher behavior (no automated test framework for CLI process spawning in this project currently — covered in Verify section below instead)

## 7. Docs

- [x] 7.1 `README.md`: update usage section to `bun run src/index.ts scrape <urls-file> [-c N]` / `bun start`
- [x] 7.2 `CHANGELOG.md`: add `[Unreleased] Changed` entry, marked **BREAKING** — CLI invocation is now subcommand-based

## 8. Verify

- [x] 8.1 `bun run lint` clean
- [x] 8.2 `bun test` passing
- [x] 8.3 `bun run build` succeeds
- [x] 8.4 Manual smoke test: `bun start` (via updated `package.json` script) runs the scrape flow identically to before this change; `bun run src/index.ts` (no args) and `bun run src/index.ts bogus` both print usage and exit non-zero; `bun run src/index.ts --help` exits 0
