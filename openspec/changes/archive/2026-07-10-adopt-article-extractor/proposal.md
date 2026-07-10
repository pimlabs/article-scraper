## Why

Selector-based extraction (`config.selectors`) requires per-site tuning before every new target — hit this firsthand: default `h1`/`article` selectors returned empty title/content on a real WordPress-themed site until selectors were hand-adjusted to that theme's markup. The project's actual goal is scraping many different sites with minimal per-site config, which selector-tuning works against. Swapping the extraction engine for a readability-heuristic library (`@extractus/article-extractor`, built on `@mozilla/readability`) gets usable results out of the box across arbitrary site layouts, at the cost of being heuristic rather than exact.

## What Changes

- Replace selector-driven content/title/author/date extraction in `parseArticle` with `@extractus/article-extractor`'s `extractFromHtml(html, url)` as the primary path. **BREAKING**: `parseArticle` becomes `async` (the library's API is Promise-based); `index.ts` must `await` it.
- `config.selectors` becomes a fully optional override (all fields optional, no defaults) — when a field is set, it overrides that specific field's auto-extracted value via the existing cheerio selector logic; when unset (the new default), the auto-extractor's result is used as-is.
- **BREAKING**: When auto-extraction yields no usable content (library returns `null`, or `content`/`title` are empty after any selector overrides are applied), `parseArticle` throws instead of silently returning an article with empty fields — this is now recorded in `failed.jsonl` like a fetch failure, not saved as an empty "success" row. This directly fixes the failure mode that motivated this change (empty JSONL rows from selector mismatch).
- `Article.contentHtml` now comes from the extractor's sanitized `content` HTML (instead of the raw selector's `innerHTML`); `Article.content` (plain text) is derived from that same HTML by stripping tags, so its value may differ slightly from the old selector-based text (extractor applies its own readability/sanitization).
- New dependency: `@extractus/article-extractor` (pulls in `@mozilla/readability`, `linkedom`, `sanitize-html` transitively) — increases compiled binary size; accepted per priorities discussed (result quality across many sites over binary leanness).

## Capabilities

### New Capabilities
- `article-extraction`: auto-extract title/content/author/date from arbitrary article HTML via readability heuristics, with optional per-field CSS selector overrides and failure-on-empty-result behavior.

### Modified Capabilities
- `markdown-export`: the "HTML-preserving content extraction" requirement currently describes `contentHtml` as coming from the configured content selector's inner HTML — this changes to come from the auto-extractor's sanitized content (or the selector override, when set for `content`). No change to the exporter itself (still consumes `Article.contentHtml`).

## Impact

- `src/parser.ts`: `parseArticle` becomes `async`, delegates to `extractFromHtml`, applies optional selector overrides, throws `ParseError` (new) on empty result.
- `src/config.ts`: `selectors` fields become optional with no defaults in `defaultConfig`.
- `src/index.ts`: `await parseArticle(...)`; catch the new `ParseError` alongside `FetchError` and route to `storage.saveFailed`.
- `src/parser.test.ts`: rewritten for async `parseArticle`, using realistic article-length HTML fixtures (Readability has a content-length heuristic that trivial one-line fixtures won't satisfy).
- `package.json`/`bun.lock`: add `@extractus/article-extractor`.
- `README.md`, `config.json`: document that `selectors` is now optional/override-only.
- No change to `fetchWithRetry`, `Storage`, `pool.ts`, or the Markdown exporter's own logic.
