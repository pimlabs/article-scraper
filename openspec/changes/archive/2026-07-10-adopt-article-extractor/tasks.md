## 1. Dependencies

- [x] 1.1 `bun add @extractus/article-extractor`

## 2. Config: optional selectors

- [x] 2.1 In `src/config.ts`, make all `selectors` fields optional (`title?`, `content?`, `author?`, `date?`)
- [x] 2.2 Set `defaultConfig.selectors` to `{}` (remove the baked-in `h1`/`article`/`.author, [rel='author']`/`time, .date, .published` defaults)
- [x] 2.3 Remove `selectors` block from `config.json` (or leave commented/empty — it's now purely opt-in)

## 3. Parser: auto-extraction + override + failure

- [x] 3.1 Add `ParseError` class to `src/parser.ts`, mirroring `FetchError`'s shape (`message`, `url`, optional `cause`)
- [x] 3.2 Make `parseArticle` `async`; call `extractFromHtml(html, url)` from `@extractus/article-extractor` as the base result
- [x] 3.3 Apply `config.selectors` overrides per-field (title/content/author/date) using existing cheerio logic, only when each selector is set
- [x] 3.4 Derive `Article.content` (plain text) from the final `contentHtml` via `cheerio.load(contentHtml).text().trim().replace(/\s+/g, " ")`
- [x] 3.5 Throw `ParseError` when final `title` or `content` is empty after auto-extraction + overrides

## 4. Wire into pipeline

- [x] 4.1 In `src/index.ts`, `await parseArticle(url, html, config)`
- [x] 4.2 Catch `ParseError` alongside `FetchError` in the per-URL handler; route to `storage.saveFailed` with the error message, same as fetch failures

## 5. Tests

- [x] 5.1 Rewrite `src/parser.test.ts` for async `parseArticle`, using a realistic-length article HTML fixture (enough text to satisfy Readability's ~200-char content threshold)
- [x] 5.2 Test: no selectors configured → auto-extracted title/content/author/date populated
- [x] 5.3 Test: single-field selector override (e.g. `title`) changes only that field, others still auto-extracted
- [x] 5.4 Test: `extractFromHtml` yields nothing usable (tiny/empty-content HTML, no overrides) → `parseArticle` throws `ParseError`
- [x] 5.5 Test: override rescues an otherwise-empty extraction (small HTML, but `config.selectors.content` matches real content) → succeeds
- [x] 5.6 Update `src/exporters/markdown.test.ts` if it constructs `Article` fixtures manually (no `parseArticle` call there — verify it still compiles against the `Article` type; content/contentHtml shape is unchanged)

## 6. Docs

- [x] 6.1 `README.md`: document zero-config auto-extraction as the default, `selectors` as an optional per-field override, and that empty results now go to `failed.jsonl` instead of an empty JSONL row
- [x] 6.2 `CHANGELOG.md`: add `[Unreleased]` entry — **Changed** (auto-extraction is now the default engine, `parseArticle` is async) and note the **BREAKING** empty-result-becomes-failure behavior change

## 7. Verify

- [x] 7.1 `bun run lint` clean
- [x] 7.2 `bun test` passing
- [x] 7.3 `bun run build` succeeds (confirm the new dependency chain bundles/compiles correctly)
- [x] 7.4 Manual smoke test: run against a real article URL via a throwaway urls file with **no** `selectors` configured, confirm title/content populate correctly without any tuning
- [x] 7.5 Manual smoke test: run against a URL known to be a non-article page (e.g. a listing/category page) and confirm it lands in `failed.jsonl` instead of an empty `articles.jsonl` row
      (Verified: ParseError correctly guards true-empty extraction. Listing pages with substantial concatenated text still pass — that's a distinct problem, tracked as the listing/pagination crawl backlog item, not a defect in this change.)
