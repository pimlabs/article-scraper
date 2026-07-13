## 1. Config

- [x] 1.1 Add `crawl: { maxPages: number }` to `ScraperConfig` (`src/config.ts`)
- [x] 1.2 Add `crawl: { maxPages: 5 }` to `defaultConfig`
- [x] 1.3 Add `"crawl": { "maxPages": 5 }` to `config.json`

## 2. Crawler module (`src/crawler.ts`)

- [x] 2.1 `isPaginationUrl(url: string): boolean` — matches `/page/\d+/?$` or `[?&](page|paged)=\d+` (used both to exclude pagination links from article candidates and to detect numbered-pattern pagination)
- [x] 2.2 `extractSameOriginLinks(html: string, baseUrl: string): string[]` — cheerio: collect `<a href>`, resolve relative URLs against `baseUrl`, exclude `mailto:`/`tel:`/`javascript:`/fragment-only/cross-origin/`isPaginationUrl` matches, dedupe
- [x] 2.3 `findNextPageUrl(html: string, baseUrl: string): string | null` — priority order: `<link rel="next">`, `<a rel="next">`, anchor text match (`/^(next|berikutnya|»|›)$/i`), resolved against `baseUrl`
- [x] 2.4 `buildNumberedPageUrls(currentUrl: string, maxPages: number): string[] | null` — if `currentUrl` (or the detected next-page URL) matches a numbered pattern, generate page `2..maxPages` URLs by substituting the number; else `null`
- [x] 2.5 `discoverListingUrls(listingUrl: string, config: ScraperConfig): Promise<string[]>` — orchestrates: fetch page 1 (`fetchWithRetry`), detect numbered vs sequential pagination, fetch remaining pages (concurrent via `runPool` for numbered, sequential with `delayMs` for cursor-based, capped at `config.crawl.maxPages`), collect+dedupe article candidates across all fetched pages via `extractSameOriginLinks`

## 3. Wire into pipeline

- [x] 3.1 Create `src/commands/crawl.ts` with `runCrawlCommand(argv: string[]): Promise<void>` (mirrors `commands/scrape.ts`'s shape) — `parseArgs` for a positional listing-url, `--max-pages`/`-m` override, `-c`/`--concurrency` override
- [x] 3.2 Register `crawl` in `src/index.ts`'s dispatcher `switch` (alongside `scrape`), routing to `runCrawlCommand(rest)`
- [x] 3.3 In `runCrawlCommand`: call `discoverListingUrls`, write results to `output/discovered-urls.txt` (one per line, overwritten), filter against `storage.isVisited`, then call `processUrls` (from `src/pipeline.ts`) with the filtered list
- [x] 3.4 `scrape` command is unaffected — both commands call the same `processUrls`, no behavior change to the existing flow

*(Depends on `restructure-cli-subcommands`, which introduces the `src/commands/` dispatcher and `src/pipeline.ts` — implement that change first.)*

## 4. Tests

- [x] 4.1 `src/crawler.test.ts`: `isPaginationUrl` cases (`/page/3/`, `?page=3`, `?paged=3`, plain article URL → false)
- [x] 4.2 Test `extractSameOriginLinks`: same-origin included, cross-origin/mailto/tel/javascript/fragment-only/pagination-shaped excluded, dedup verified
- [x] 4.3 Test `findNextPageUrl`: `<link rel="next">` case, `<a rel="next">` case, text-fallback case (`next`/`berikutnya`), no-next-found case returns `null`
- [x] 4.4 Test `buildNumberedPageUrls`: numbered URL generates correct page 2..N list, non-numbered URL returns `null`

## 5. Docs

- [x] 5.1 `README.md`: document the `crawl <listing-url> [maxPages] [concurrency]` subcommand, `config.crawl.maxPages`, and `output/discovered-urls.txt`
- [x] 5.2 `CHANGELOG.md`: add `[Unreleased] Added` entry for listing crawl

## 6. Verify

- [x] 6.1 `bun run lint` clean
- [x] 6.2 `bun test` passing
- [x] 6.3 `bun run build` succeeds
- [x] 6.4 Manual smoke test: `bun run src/index.ts crawl <real-listing-url> 2` against a real paginated listing page — confirm `output/discovered-urls.txt` is populated, confirm articles land in `output/articles.jsonl` via the normal scrape pipeline, confirm re-running skips already-visited discovered URLs
