## ADDED Requirements

### Requirement: Crawl subcommand
The CLI SHALL support `bun run src/index.ts crawl <listing-url> [-m|--max-pages N] [-c|--concurrency N]` as a distinct subcommand from `scrape`, registered in the dispatcher and selected when the first argument is the literal string `crawl`.

#### Scenario: Crawl mode selected
- **WHEN** the CLI is invoked with `crawl` as the first argument and a listing URL as the second
- **THEN** the system runs listing discovery instead of reading `urls.txt`

#### Scenario: Existing invocation unaffected
- **WHEN** the CLI is invoked with a urls-file path as the first argument (not the literal `crawl`)
- **THEN** behavior is unchanged from before this capability existed

### Requirement: Article link discovery
The system SHALL discover candidate article URLs from a listing page by collecting same-origin `<a href>` links, excluding non-HTTP hrefs (`mailto:`, `tel:`, `javascript:`, fragment-only), cross-origin links, and links matching known pagination-URL shapes.

#### Scenario: Same-origin links collected
- **WHEN** a listing page contains links to articles on the same origin
- **THEN** those URLs are included in the discovered candidate set, deduplicated

#### Scenario: Non-article link kinds excluded
- **WHEN** a listing page contains `mailto:`, `tel:`, `javascript:`, fragment-only (`#...`), or cross-origin links
- **THEN** none of those are included in the discovered candidate set

#### Scenario: Pagination-shaped links excluded from candidates
- **WHEN** a listing page contains links matching a pagination URL shape (e.g. `/page/3/`, `?page=3`)
- **THEN** those links are excluded from the article candidate set (they are handled by pagination traversal, not treated as articles)

### Requirement: Pagination traversal
The system SHALL follow a listing page's pagination up to `config.crawl.maxPages`, detecting the next page via (in order) `<link rel="next">`, `<a rel="next">`, next-like anchor text, or a numbered URL pattern on the current page's own URL.

#### Scenario: rel=next found
- **WHEN** the listing page has `<link rel="next" href="...">` or `<a rel="next" href="...">`
- **THEN** that href is used as the next listing page to fetch

#### Scenario: No next signal found
- **WHEN** none of the detection methods find a next page
- **THEN** pagination stops after the current page (no error — this is normal for the last page)

#### Scenario: maxPages cap respected
- **WHEN** pagination would continue beyond `config.crawl.maxPages`
- **THEN** traversal stops at the cap, regardless of whether a next page was detected

### Requirement: Concurrent fetch for numbered pagination
When pagination resolves via a numbered URL pattern, the system SHALL generate the candidate page URLs up to `maxPages` and fetch them concurrently through the existing worker pool, rather than sequentially.

#### Scenario: Numbered pattern detected
- **WHEN** the listing URL or its next-page link matches a numbered pattern (e.g. `/page/(\d+)/`)
- **THEN** pages `2..maxPages` are fetched concurrently (bounded by `config.concurrency`)

#### Scenario: Non-numbered (cursor-based) pagination
- **WHEN** the next page is only known via an opaque `rel=next`/text-link target with no numeric pattern
- **THEN** pages are fetched one at a time, following each page's own next-link, up to `maxPages`

### Requirement: Discovered URLs reuse the existing scrape pipeline
Discovered article URLs SHALL be deduplicated against `visited.json` and then processed through the same `fetchWithRetry` + `parseArticle` + `Storage` pipeline used by the existing urls-file mode — no separate scraping logic.

#### Scenario: Already-visited URL skipped
- **WHEN** a discovered URL is already present in `visited.json`
- **THEN** it is not re-fetched or re-scraped

#### Scenario: Discovered URL scraped like any other
- **WHEN** a discovered URL is not yet visited
- **THEN** it goes through `fetchWithRetry`/`parseArticle` with the same retry, `ParseError`, and export behavior as URLs from `urls.txt`

### Requirement: Discovery audit trail
The system SHALL write all discovered candidate URLs (before visited-dedup) to `output/discovered-urls.txt`, overwritten per `crawl` invocation.

#### Scenario: Audit file written
- **WHEN** a `crawl` run completes discovery
- **THEN** `output/discovered-urls.txt` contains one discovered URL per line, reflecting that run's discovery (not appended to prior runs)
