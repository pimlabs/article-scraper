## ADDED Requirements

### Requirement: HTML-preserving content extraction
`parseArticle` SHALL populate `Article.contentHtml` with the article's sanitized content HTML, sourced from auto-extraction (`article-extraction` capability) or overridden by `config.selectors.content` when set, in addition to the flattened plain-text `Article.content` field derived from that same HTML.

#### Scenario: Auto-extraction supplies content
- **WHEN** no `config.selectors.content` override is set and auto-extraction succeeds
- **THEN** `Article.contentHtml` contains the auto-extractor's sanitized content HTML, and `Article.content` is the flattened plain text of that same HTML

#### Scenario: Selector override supplies content
- **WHEN** `config.selectors.content` is set and matches an element
- **THEN** `Article.contentHtml` contains that element's inner HTML instead of the auto-extracted content, and `Article.content` is derived from it the same way

#### Scenario: No usable content from either path
- **WHEN** neither auto-extraction nor a configured override produces non-empty content
- **THEN** `parseArticle` throws `ParseError` (per the `article-extraction` capability) rather than producing an `Article` with empty `contentHtml`/`content`

### Requirement: Config-gated output formats
`ScraperConfig` SHALL have an `outputFormats` array field controlling which exporters run per article. The JSONL ledger write (`Storage.saveArticle`) SHALL always run regardless of `outputFormats` — it is not one of the gated formats.

#### Scenario: Default config
- **WHEN** `config.json` does not specify `outputFormats`
- **THEN** the default `["jsonl"]` applies and no Markdown files are written

#### Scenario: Markdown enabled
- **WHEN** `config.json` sets `"outputFormats": ["jsonl", "markdown"]`
- **THEN** both the JSONL append and the Markdown export run for each successfully-scraped article

#### Scenario: Unrecognized format value
- **WHEN** `outputFormats` contains a value that is not `"jsonl"` or `"markdown"`
- **THEN** `loadConfig` logs a warning identifying the unrecognized value and ignores it (does not throw, does not stop the run)

### Requirement: Markdown file export
When `"markdown"` is in `outputFormats`, the system SHALL write one Markdown file per successfully-scraped article containing YAML frontmatter (`url`, `author`, `date`, `scrapedAt`) followed by a `# <title>` heading and the content converted from `Article.contentHtml` to Markdown.

#### Scenario: Successful export
- **WHEN** an article is successfully scraped and `"markdown"` is enabled
- **THEN** a file is written to `output/md/<slug>-<hash>.md` containing frontmatter, the title heading, and the Markdown-converted body

#### Scenario: Filename collision avoidance
- **WHEN** two different articles produce the same title slug
- **THEN** their filenames differ because the hash suffix is derived from each article's distinct URL

#### Scenario: Markdown write failure does not fail the article
- **WHEN** the Markdown file write fails (e.g. disk I/O error)
- **THEN** the article is still considered successfully scraped (already recorded in `articles.jsonl` and `visited.json`), the failure is logged as a warning to stderr, and the URL is NOT written to `failed.jsonl`
