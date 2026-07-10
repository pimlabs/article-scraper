## Why

The CLI currently has one implicit mode (`bun run src/index.ts [urls-file] [concurrency]`), and the planned `add-listing-crawl` change was about to bolt a second mode onto it via a positional-argument hack (`argv[2] === "crawl"`). That doesn't scale — as more modes are added (crawl now, likely export/convert later), positional-argument dispatch gets ambiguous and undiscoverable. Restructuring into proper subcommands now, before `crawl` lands, avoids building the hack and then immediately reworking it.

## What Changes

- `index.ts` becomes a thin dispatcher: reads the first CLI argument as a subcommand name, routes to a command handler, prints usage and exits non-zero on missing/unknown subcommand or `-h`/`--help`.
- The current urls-file scrape flow moves into `src/commands/scrape.ts` (`runScrapeCommand(argv)`), using `node:util`'s `parseArgs` (built-in, no new dependency) for its own flags instead of raw positional `process.argv` indexing.
- **BREAKING**: CLI invocation shape changes from `bun run src/index.ts urls.txt 5` to `bun run src/index.ts scrape urls.txt -c 5` (subcommand required; concurrency becomes a `-c`/`--concurrency` flag instead of a bare positional). `package.json`'s `start` script is updated so `bun start` keeps working unchanged for the common case.
- The per-URL worker-pool loop (fetch + parse + save + export + progress/counters) is extracted from `index.ts` into `src/pipeline.ts` as `processUrls(urls, config, storage)` — shared infrastructure, not specific to any one command, so future commands (`crawl`, later ones) can reuse it without importing another command module.

## Capabilities

### New Capabilities
- `cli-dispatch`: subcommand-based CLI entry (parse subcommand, route to handler, usage/help output, unknown-subcommand error handling).

### Modified Capabilities
(none — this is a structural refactor of the CLI entry point and the existing scrape flow's invocation shape; no change to `article-extraction`, `markdown-export` behavior, or `ScraperConfig`'s fields beyond how the CLI populates them)

## Impact

- `src/index.ts`: rewritten as a dispatcher only.
- New `src/commands/scrape.ts`: current urls-file flow, using `parseArgs`.
- New `src/pipeline.ts`: `processUrls` extracted verbatim (behavior-preserving) from the current `index.ts` worker-pool loop.
- `package.json`: `start` script updated to invoke the `scrape` subcommand.
- `README.md`, `CHANGELOG.md`: document the new invocation shape (**BREAKING**).
- `add-listing-crawl` (planned, not yet implemented): its task list is updated to add `src/commands/crawl.ts` + route it from the dispatcher, instead of the positional-arg hack it was originally scoped around.
- No change to `fetcher.ts`, `parser.ts`, `pool.ts`, `storage.ts`, `config.ts`, or either exporter.
