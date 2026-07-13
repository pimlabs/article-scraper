# Changelog

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versioning follows [SemVer](https://semver.org/).

## [Unreleased]

### Added
- External `config.json`, read at runtime so the compiled binary stays portable.
- Biome lint/format, `bun:test` scaffold, GitHub Actions CI, and a tag-triggered release workflow.
- Markdown export: opt-in `outputFormats: ["jsonl", "markdown"]` writes one `.md` file per article (frontmatter + converted HTML content) to `output/md/`, alongside the existing JSONL ledger.
- `crawl` subcommand: discover article URLs from a listing page and its pagination (`rel=next`/text/URL-pattern detection, concurrent fetch for numbered pagination), then scrape them through the same pipeline as `scrape`. `config.crawl.maxPages` (default 5) caps how many listing pages are traversed; discovered candidates are logged to `output/discovered-urls.txt`.

### Changed
- **BREAKING**: extraction engine switched from selector-only to auto-extraction (`@extractus/article-extractor`, readability heuristic) as the default, with `config.selectors` now an optional per-field override instead of a required/default-baked config. `parseArticle` is now `async`.
- **BREAKING**: an article whose title/content is still empty after auto-extraction + overrides is now recorded in `output/failed.jsonl` (throws `ParseError`) instead of being saved as an empty row in `output/articles.jsonl`.
- **BREAKING**: CLI is now subcommand-based — `bun run src/index.ts urls.txt 5` becomes `bun run src/index.ts scrape urls.txt -c 5`. `bun start` still works unchanged (script updated to include the `scrape` subcommand). `-h`/`--help` and unknown-subcommand handling added.

### Fixed
- Operator precedence bug in `parser.ts` date extraction (`??` mixed with `||`).
