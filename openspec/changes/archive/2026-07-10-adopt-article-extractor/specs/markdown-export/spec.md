## MODIFIED Requirements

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
