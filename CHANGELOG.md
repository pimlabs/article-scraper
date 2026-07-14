# Changelog

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versioning follows [SemVer](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-07-14

### Added
- External `config.json`, read at runtime so the compiled binary stays portable.
- Biome lint/format, `bun:test` scaffold, GitHub Actions CI, and a tag-triggered release workflow.
- Markdown export: opt-in `outputFormats: ["jsonl", "markdown"]` writes one `.md` file per article (frontmatter + converted HTML content) to `output/md/`, alongside the existing JSONL ledger.
- `crawl` subcommand: discover article URLs from a listing page and its pagination (`rel=next`/text/URL-pattern detection, concurrent fetch for numbered pagination), then scrape them through the same pipeline as `scrape`. `config.crawl.maxPages` (default 5) caps how many listing pages are traversed; discovered candidates are logged to `output/discovered-urls.txt`.

### Changed
- **BREAKING**: extraction engine switched from selector-only to auto-extraction (`@extractus/article-extractor`, readability heuristic) as the default, with `config.selectors` now an optional per-field override instead of a required/default-baked config. `parseArticle` is now `async`.
- **BREAKING**: an article whose title/content is still empty after auto-extraction + overrides is now recorded in `output/failed.jsonl` (throws `ParseError`) instead of being saved as an empty row in `output/articles.jsonl`.
- **BREAKING**: CLI is now subcommand-based — `bun run src/index.ts urls.txt 5` becomes `bun run src/index.ts scrape urls.txt -c 5`. `bun start` still works unchanged (script updated to include the `scrape` subcommand). `-h`/`--help` and unknown-subcommand handling added.
- Internal: `pipeline.ts` no longer writes to the console directly — `processUrls` takes optional `onProgress`/`onError` callbacks instead, making it usable without a terminal (e.g. a future MCP tool). `commands/scrape.ts` and `commands/crawl.ts` each split into a pure `resolve*Run()` (config/discovery resolution, no console I/O, directly unit-testable) and a thin `run*Command()` (argv parsing + console output). Minor observable change: the `crawl` subcommand's pre-discovery "Discovery: `<url>` (maxPages: N)" line is no longer printed (the same info is shown right after discovery completes instead).
- Internal: domain engine (`fetcher.ts`, `parser.ts`, `pool.ts`, `storage.ts`, `crawler.ts`) moved into `src/core/`, grouped the same way `commands/` and `exporters/` already were. No behavior change.

### Fixed
- Operator precedence bug in `parser.ts` date extraction (`??` mixed with `||`).

[Unreleased]: https://github.com/pimlabs/article-scraper/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/pimlabs/article-scraper/releases/tag/v0.1.0
