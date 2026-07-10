## ADDED Requirements

### Requirement: Auto-extraction as the default extraction path
`parseArticle` SHALL extract title, content, author, and date from fetched HTML using a readability heuristic (`@extractus/article-extractor`'s `extractFromHtml`), without requiring any site-specific configuration.

#### Scenario: No selectors configured
- **WHEN** `config.selectors` has no fields set (the default)
- **THEN** `parseArticle` returns an `Article` populated entirely from the auto-extractor's result

#### Scenario: Auto-extraction succeeds on an unconfigured site
- **WHEN** a URL from a site never seen before is scraped with default config
- **THEN** `title` and `content` are non-empty, reflecting the auto-extractor's best-effort result, with no selector tuning required

### Requirement: Per-field selector override
`config.selectors` fields (`title`, `content`, `author`, `date`) SHALL each be optional. When a field is set, its value SHALL override the auto-extractor's result for that field only; unset fields SHALL continue to use the auto-extracted value.

#### Scenario: Single field override
- **WHEN** `config.selectors.title` is set but `content`/`author`/`date` are not
- **THEN** the resulting `Article.title` comes from the configured selector, while `content`, `author`, and `date` come from auto-extraction

#### Scenario: No defaults applied
- **WHEN** `config.json` omits `selectors` entirely
- **THEN** no selector override is applied to any field (no baked-in default selectors)

### Requirement: Failure on empty extraction result
`parseArticle` SHALL throw a `ParseError` when, after auto-extraction and any configured overrides, `title` or `content` is empty. This SHALL be treated the same as a fetch failure by the caller: the URL is recorded in `failed.jsonl` with the failure reason, and is NOT written to `articles.jsonl` or marked visited as a success.

#### Scenario: Auto-extraction returns nothing usable
- **WHEN** `extractFromHtml` returns `null` (or an empty title/content) for a given page, and no selector override supplies a non-empty value for the missing field
- **THEN** `parseArticle` throws `ParseError`, and the URL ends up in `failed.jsonl`, not `articles.jsonl`

#### Scenario: Override rescues a failed auto-extraction
- **WHEN** auto-extraction alone would fail (empty content) but `config.selectors.content` is set and matches non-empty content
- **THEN** `parseArticle` succeeds using the override value
