## Why

Scraped articles land only in `articles.jsonl` as flattened plain text (`.text()` strips all tags) — not something readable or archivable, and formatting (headings, bold, lists, links) in the source article is lost. The tool's actual goal is human-consumable output; Markdown is the first, cheapest format since it maps closely to HTML structure.

## What Changes

- `parseArticle` gains an HTML-preserving extraction path: capture the content selector's inner HTML (not just flattened `.text()`) so structure survives.
- Add a Markdown exporter that converts that HTML to Markdown (via an HTML-to-Markdown library, e.g. `turndown`) and writes one `.md` file per successfully-scraped article (title heading + frontmatter metadata + converted body).
- Add `outputFormats` to `ScraperConfig` (e.g. `["jsonl"]` default, opt into `"markdown"`) so existing JSONL-only behavior is unchanged unless explicitly enabled.
- `index.ts` runs the configured exporter(s) after a successful `parseArticle`, alongside the existing `Storage.saveArticle` JSONL append — JSONL remains the resumable ledger, unchanged in format.
- New `output/md/<slug>.md` per article, filename derived from the article URL/title.

## Capabilities

### New Capabilities
- `markdown-export`: convert a scraped article's HTML content into a Markdown file on disk, filename derivation, and the `outputFormats` config gate that controls whether it runs.

### Modified Capabilities
(none — this is additive: `Article` gains a new field for HTML content, existing `content` plain-text field and JSONL format are unchanged; no existing recorded spec behavior changes)

## Impact

- `src/parser.ts`: extract content selector's inner HTML in addition to the existing flattened `.text()` field.
- `src/config.ts`: add `outputFormats: OutputFormat[]` field + default (`["jsonl"]`).
- `src/index.ts`: invoke exporter after successful parse, gated by `outputFormats`.
- New `src/exporters/markdown.ts`: HTML→MD conversion + file write, filename derivation.
- New dependency: `turndown` (+ `@types/turndown`).
- `config.json`, `README.md`: document the new option.
- No change to `visited.json`/dedup/resume logic.
