## 1. Dependencies

- [x] 1.1 `bun add turndown` + `bun add -d @types/turndown`

## 2. Config

- [x] 2.1 Add `OutputFormat = "jsonl" | "markdown"` type and `outputFormats: OutputFormat[]` field to `ScraperConfig` (`src/config.ts`)
- [x] 2.2 Add `outputFormats: ["jsonl"]` to `defaultConfig`
- [x] 2.3 In `loadConfig`, validate `overrides.outputFormats` entries against known `OutputFormat` values; log a warning (`console.warn`) and drop unrecognized ones instead of throwing
- [x] 2.4 Add `outputFormats: ["jsonl"]` to `config.json` (documents the option without changing default behavior)

## 3. Parser: HTML-preserving extraction

- [x] 3.1 Add `contentHtml: string` to the `Article` interface (`src/parser.ts`)
- [x] 3.2 In `parseArticle`, extract `$(content).first().html() ?? ""` into `contentHtml`, alongside the existing `content` (plain-text) extraction — no change to existing fields
- [x] 3.3 Update `src/parser.test.ts`: assert `contentHtml` is populated when the content selector matches, and is `""` when it doesn't (mirrors existing `content` test cases)

## 4. Markdown exporter

- [x] 4.1 Create `src/exporters/markdown.ts` with `slugify(title: string): string` (lowercase, ASCII-fold, non-alphanumeric → `-`, collapse repeats, truncate ~80 chars)
- [x] 4.2 Add `hashUrl(url: string): string` — first 8 hex chars of a SHA-256 digest of the URL (use `Bun.CryptoHasher` or `node:crypto`)
- [x] 4.3 Implement `exportMarkdown(article: Article, config: ScraperConfig): Promise<void>`: build YAML frontmatter (`url`, `author`, `date`, `scrapedAt`) + `# <title>` + turndown-converted `contentHtml`, write to `output/md/<slug>-<hash>.md` (create dir if missing)
- [x] 4.4 `exportMarkdown` failures (write errors) are caught internally and logged via `console.warn`, not re-thrown — caller must not treat them as article failures

## 5. Wire into pipeline

- [x] 5.1 In `src/index.ts`, after `storage.saveArticle(article)` succeeds, call `exportMarkdown(article, config)` if `config.outputFormats.includes("markdown")`
- [x] 5.2 Confirm JSONL append and `visited.json` behavior is unaffected (no change to `Storage` class)

## 6. Tests

- [x] 6.1 Add `src/exporters/markdown.test.ts`: `slugify` cases (spaces, punctuation, unicode, long titles), `hashUrl` determinism (same URL → same hash, different URL → different hash)
- [x] 6.2 Test `exportMarkdown` writes expected frontmatter + heading + converted body to a temp/test output dir for a sample `Article` with headings/bold/list HTML in `contentHtml`

## 7. Docs

- [x] 7.1 `README.md`: document `outputFormats` config option and `output/md/` output location
- [x] 7.2 `CHANGELOG.md`: add `[Unreleased] Added` entry for Markdown export

## 8. Verify

- [x] 8.1 `bun run lint` clean
- [x] 8.2 `bun test` passing
- [x] 8.3 `bun run build` succeeds
- [x] 8.4 Manual smoke test: enable `"markdown"` in a local (uncommitted) `config.json`, run against a real article URL via a throwaway urls file, confirm `output/md/*.md` renders headings/bold/lists correctly
