## Why

`urls.txt` must currently be curated by hand, one article URL per line. Real-world usage is often "scrape everything under this category/listing page" (confirmed with a concrete example: a category archive page with pagination) rather than a pre-known list of article URLs. Discovering article links from a listing page (and following its pagination) removes that manual step.

## What Changes

- New CLI subcommand: `bun run src/index.ts crawl <listing-url> [-m|--max-pages N] [-c|--concurrency N]`, registered in the dispatcher introduced by `restructure-cli-subcommands` (implemented first) alongside the existing `scrape` subcommand.
- New discovery phase: fetch the listing page (and its pagination, up to `maxPages`), extract candidate article links via a same-origin-link heuristic (no CSS selector configuration required — consistent with `article-extraction`'s zero-config default).
- Pagination auto-detected: `<link rel="next">`/`<a rel="next">` first, text-based fallback (`next`, `berikutnya`, `»`, `›`), URL-pattern fallback (`?page=N`, `/page/N/`-style). When a numbered URL pattern is detected up front, candidate listing pages are fetched concurrently through the existing worker pool; otherwise pagination is followed sequentially (next URL isn't known until the current page is fetched).
- Discovered article URLs feed directly into the existing scrape pipeline (`fetchWithRetry` + `parseArticle` + `Storage`, worker-pooled) — no separate/duplicate scraping logic. A listing page's own link noise (nav/footer/non-article links that slip through discovery) is naturally filtered out by `article-extraction`'s existing `ParseError`-on-empty-result behavior; discovery doesn't need to be precise.
- Discovered URLs are written to `output/discovered-urls.txt` as an audit trail before scraping begins.

## Capabilities

### New Capabilities
- `listing-crawl`: discover article URLs from a listing page and its pagination, then hand them to the existing single-article scrape pipeline.

### Modified Capabilities
(none — `article-extraction` and `markdown-export` are consumed as-is by the discovered URLs; no requirement changes to either)

## Impact

- New `src/commands/crawl.ts` (`runCrawlCommand`), registered in `src/index.ts`'s dispatcher; reuses `processUrls` from `src/pipeline.ts` (both provided by `restructure-cli-subcommands`) — no separate/duplicate scraping logic.
- New `src/crawler.ts`: listing page fetch, pagination detection, link extraction — uses `fetchWithRetry` (same retry/backoff/timeout/UA as article fetches) and `cheerio` (already a dependency, no new one needed).
- `config.ts`: add a `crawl` config block (`maxPages` default, discovery exclude patterns if needed).
- `README.md`: document the `crawl` subcommand.
- No change to `fetchWithRetry`, `parseArticle`, `Storage`, `pool.ts`, or either exporter.
