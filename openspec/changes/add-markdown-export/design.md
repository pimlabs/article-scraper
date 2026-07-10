## Context

`parseArticle` (`src/parser.ts`) currently extracts the content selector via `.text().trim().replace(/\s+/g, " ")` — this flattens all markup (headings, bold, lists, links) into a single plain-text line, by design, for the JSONL ledger. Markdown export needs the original structure, so extraction needs a second, HTML-preserving path alongside the existing plain-text one. This also introduces the project's first new runtime dependency since initial setup (`turndown`), and a new field on the `Article` type — hence a design doc.

## Goals / Non-Goals

**Goals:**
- Preserve heading/bold/list/link structure from the source article's content HTML through to a `.md` file.
- Keep JSONL output and its `content` (plain-text) field byte-for-byte unchanged — this is purely additive.
- Markdown export opt-in via config, off by default (`outputFormats: ["jsonl"]`).
- One `.md` file per article, filename stable/collision-free across a run.

**Non-Goals:**
- No GFM extras (tables, strikethrough, footnotes) in v1 — plain `turndown` defaults only. Revisit as a follow-up if a target site needs tables.
- No retroactive export for articles already in `articles.jsonl` from before this change (their JSONL records don't have HTML content). Re-running against those URLs requires clearing them from `visited.json` first — that's existing resume behavior, not new.
- No DOCX/PDF in this change (separate proposals later).
- No sanitization/rewriting of relative image/link URLs found in the article body — they're passed through as-is from the source HTML.

## Decisions

**1. `Article` gains `contentHtml: string` (not a replacement for `content`).**
`parser.ts` extracts both: `$(content).first().text()...` (existing, for JSONL) and `$(content).first().html() ?? ""` (new, for Markdown). Alternative considered: store only HTML and derive plain text from it — rejected, it's a needless behavior change to the already-working JSONL path for a capability (Markdown) that not everyone will enable.

**2. Markdown conversion via `turndown`, default options (ATX headings, `-` bullets).**
Smallest well-maintained HTML→MD converter, zero-config default output is already GFM-flavored-enough for headings/bold/lists/links. Alternative considered: hand-rolled cheerio-node-walker — more code, more edge cases, no benefit over an existing library for a CLI tool that already accepts npm dependencies (`cheerio`).

**3. Filename: `<slug-of-title>-<8-char-hash-of-url>.md`.**
Title alone collides easily (same headline reused, or empty/near-empty titles); URL alone is often too long/ugly for a filename. Hash suffix (first 8 hex chars of a SHA-256 of the URL) guarantees uniqueness per source URL without needing a lookup table. Slug: lowercase, ASCII-fold, non-alphanumeric → `-`, collapse repeats, truncate to ~80 chars before the hash suffix.

**4. Output layout: `output/md/<file>.md`, one exporter module (`src/exporters/markdown.ts`) exporting `exportMarkdown(article, config): Promise<void>`.**
Mirrors the existing `output/` convention (`articles.jsonl`, `visited.json`, `failed.jsonl` all live there already). Keeping exporters in their own directory anticipates the later DOCX/PDF exporters mentioned in the roadmap without over-engineering an abstraction now — just a matching function signature per exporter, dispatched from `index.ts` by `outputFormats`.

**5. File content: YAML frontmatter (`url`, `author`, `date`, `scrapedAt`) + `# title` + converted body.**
Keeps the metadata that's in the JSONL record attached to the Markdown file too, so a `.md` file is self-contained (no need to cross-reference `articles.jsonl` to know source URL/date).

**6. Markdown export failure does not fail the article / does not write to `failed.jsonl`.**
The JSONL save (source of truth, resumable) already succeeded by the time the exporter runs. A write failure on the `.md` file (e.g. disk full, bad path) is logged to stderr as a warning and the run continues — re-running would otherwise be blocked from ever retrying that URL (it's already in `visited.json`) for a problem unrelated to the fetch/parse itself.

## Risks / Trade-offs

- **[Risk] Real-world article HTML is often messy (nested `<div>`s, inline styles, ads-related markup caught by a broad content selector) → turndown output may include noise.** Mitigation: none automated in v1; this is inherent to selector-based scraping (same issue already exists for the plain-text path) — noted as a known limitation, not a blocker.
- **[Risk] `outputFormats` typo in `config.json` (e.g. `"md"` instead of `"markdown"`) silently no-ops.** Mitigation: validate the array against known formats at config-load time and log a warning for unrecognized entries (cheap to add, prevents a confusing "nothing happened" case).
- **[Trade-off] Two representations of content (`content` + `contentHtml`) roughly double the size of each JSONL line.** Accepted — JSONL is already local/disposable output, not a wire format with size constraints.

## Migration Plan

None — additive only. No existing data migrates; `outputFormats` defaults to current behavior (`["jsonl"]`) so existing users/CI see no change unless they opt in.
