## Context

`parseArticle` currently does 100% selector-driven extraction (`$(config.selectors.title).first().text()`, etc). This requires a correctly-tuned `config.selectors` per target site, confirmed painful in practice (default `h1`/`article` selectors silently returned empty fields on a real WordPress-themed page — required manually inspecting the page's HTML to find `h3.page-title`/`.entry-content`). The user's stated priority: use this tool across many different sites, minimal config, prefer good-enough auto-extraction over exact-but-manual selectors. `@extractus/article-extractor` (readability heuristic, MIT, wraps `@mozilla/readability` + `linkedom` + `sanitize-html`) directly addresses this.

## Goals / Non-Goals

**Goals:**
- Auto-extract title/content/author/date from arbitrary article HTML with zero required config.
- Keep `config.selectors` as an escape hatch — per-field override for sites where the heuristic picks the wrong element.
- Turn "extraction produced nothing useful" into a recorded failure (`failed.jsonl`) instead of a silent empty-field success, since that's the exact failure mode that motivated this change.
- Preserve `fetchWithRetry`'s retry/backoff/timeout/UA control — the extractor consumes already-fetched HTML (`extractFromHtml`), it does not do its own fetch.

**Non-Goals:**
- No change to fetch/retry/pool/storage/resume logic.
- No attempt to keep byte-identical `content`/`contentHtml` values to the old selector-based extraction — this is an intentional behavior change (proposal is **BREAKING**).
- No configurable choice of extraction engine (e.g. keep both selector-only and auto-extract as switchable strategies) — auto-extract-with-override is the only mode going forward. Revisit only if a concrete case shows the heuristic is unworkable for a target site class.

## Decisions

**1. `extractFromHtml(html, url, parserOptions)` over `extract(url)`.**
`extract(url)` does its own fetch internally — using it would mean losing `fetchWithRetry`'s retry/backoff/timeout/custom User-Agent, or running two fetches per URL. `extractFromHtml` takes HTML we already fetched, so `fetchWithRetry` stays exactly as-is and only the parsing stage changes.

**2. `parseArticle` becomes `async`.**
Required — `extractFromHtml` returns a Promise. `index.ts`'s call site changes from `parseArticle(url, html, config)` to `await parseArticle(url, html, config)`. This is the one call site; no other module calls `parseArticle`.

**3. Selector overrides apply per-field, after auto-extraction, using the existing cheerio logic.**
For each of `title`/`content`/`author`/`date`: if `config.selectors.<field>` is set, run the old `$(selector).first().text()` (or `.attr("datetime")` for date) against the raw HTML and use that value instead of the extractor's. This is additive on top of `extractFromHtml`'s result, not a replacement code path — keeps the override mechanism small (no parallel "manual mode"). `contentHtml` override uses `.html()` same as before this change (see change `add-markdown-export`).

**4. `defaultConfig.selectors` becomes `{}` (all fields undefined) — no more baked-in `h1`/`article`/`.author, [rel='author']`/`time, .date, .published` defaults.**
Those defaults were guesses about "common" markup that turned out wrong for a real site; auto-extraction replaces the need for a guessed starting point. Keeping them would mean the override path silently fires on every single article (since the fields are always "set"), defeating the purpose of override-only-when-needed.

**5. Failure condition: throw `ParseError` (new, mirrors `FetchError`'s shape) when, after overrides, `title` or `content` is empty.**
Matches the design of `markdown-export`'s `contentHtml`-empty handling precedent but goes further: previously an empty title/content was accepted as a "successful" scrape with junk data; now it's treated the same as a fetch failure — logged to `failed.jsonl` with a reason, so the run summary and resumability correctly reflect that the URL wasn't usefully scraped. `index.ts`'s catch block already branches on error type (`FetchError` vs generic) — add a `ParseError` branch with its own message.

**6. Plain-text `Article.content` derived from the extractor's `content` HTML via `cheerio.load(html).text().trim().replace(/\s+/g, " ")`.**
Keeps `cheerio` as a dependency (still needed for selector overrides) and keeps `content`'s shape/whitespace-collapsing behavior consistent with the pre-change code, just fed from the new HTML source.

## Risks / Trade-offs

- **[Risk] Compiled binary size grows noticeably** (`@mozilla/readability` + `linkedom` + `sanitize-html` transitively). Mitigation: none — explicitly accepted; user priority is extraction quality/coverage over binary leanness.
- **[Risk] Readability heuristics can still misfire** (pick nav/sidebar as "content", or return `null` on unusual layouts e.g. SPA-rendered pages with no server HTML). Mitigation: the per-field `config.selectors` override exists for exactly this case; `ParseError` on total failure surfaces the problem in `failed.jsonl` instead of hiding it.
- **[Risk] Existing `parser.test.ts` fixtures are too small to satisfy Readability's `contentLengthThreshold` (default 200 chars)** — trivial fixtures like `<article>Isi</article>` will make `extractFromHtml` return `null` where the old selector-based test expected a populated `Article`. Mitigation: task list rewrites fixtures with realistic-length article HTML; tests for the override mechanism and the `ParseError` path use deliberately-small HTML to exercise those cases specifically.
- **[Trade-off] `content`/`contentHtml` values will differ from what the same site produced under the old selector code** (already-archived `add-markdown-export` change's exported `.md` files were generated under the old extraction — not regenerated, no migration needed since Markdown/JSONL output is disposable, not versioned data).

## Migration Plan

None required for stored data (`articles.jsonl`, `visited.json`, `output/md/*.md` are disposable run output). Existing `config.json` files with `selectors` already set continue to work unchanged (same override semantics, just no longer defaulted when absent). No config migration script needed — this is a source-level dependency/behavior change, not a data schema change.
