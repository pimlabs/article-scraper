# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
bun install                        # install deps
bun start                                    # run scraper (uses urls.txt + config.json, or built-in defaults)
bun run src/index.ts scrape urls.txt -c 5    # run with explicit <urls-file> and concurrency override
bun run build                      # compile to standalone binary: dist/article-scraper
bun run lint                       # Biome check (lint + format + import order)
bun run lint:fix                   # Biome check --write
bun test                           # bun:test (co-located *.test.ts files, e.g. src/parser.test.ts)
```

CI (`.github/workflows/ci.yml`) runs lint + test + build on push/PR to `main`. Releases (`.github/workflows/release.yml`) trigger on `v*.*.*` tags: build + attach the binary to a GitHub Release.

## Git conventions

- One logical concern per commit (don't batch an unrelated fix with a feature). Split before committing if the working tree has mixed changes.
- Conventional Commits style subject (`fix(scope): ...`, `feat(scope): ...`, `docs: ...`, `chore: ...`). Body explains *why* when the change isn't self-evident from the diff.
- Never `--amend` or force-push shared history; always create a new commit.
- **Branching**: `main` stays clean — no direct commits. Work happens on feature branches (`feat/xxx`, `fix/xxx`), merged into `main` via PR.
- **Pushing**: push a branch when the feature is solid (working + committed cleanly), not on every commit.
- **Releases**: tag with SemVer (`vMAJOR.MINOR.PATCH`) once published; update `CHANGELOG.md` (Keep a Changelog format) before tagging — the tag push triggers the release workflow.
- **PR review**: required before merging to `main` once this repo has more than one contributor.

## Planning workflow

Two layers, don't mix them:

- `ROADMAP.md` — high-level milestones, updated as milestones/status change. Not a place for implementation detail.
- OpenSpec changes (`openspec/changes/<name>/`) — per-feature spec, created via the `openspec-propose`/`opsx:propose` skill when a roadmap item is ready to build, then archived via `openspec-archive-change` when done. Update the corresponding `ROADMAP.md` line when a change's status changes.

## Architecture

Bun + TypeScript CLI scraper. Subcommand-dispatch entry; each subcommand resolves its run (pure, no console I/O) then hands a URL list to the shared worker-pool pipeline:

```
index.ts (subcommand dispatcher, node:util parseArgs: scrape, crawl)
  -> commands/scrape.ts  resolveScrapeRun() + runScrapeCommand()  — loads urls.txt
  -> commands/crawl.ts   resolveCrawlRun() + runCrawlCommand()    — discovery via core/crawler.ts
       -> pipeline.ts    processUrls()  — shared worker-pool loop (onProgress/onError callbacks), reused by every command
            -> core/fetcher.ts  fetchWithRetry()   — fetch with timeout + exponential backoff, throws FetchError
            -> core/parser.ts   parseArticle()     — auto-extraction (readability) by default, config.selectors as optional per-field override, throws ParseError if title/content end up empty
            -> core/storage.ts  Storage class      — append JSONL + dedup tracking
            -> exporters/markdown.ts  exportMarkdown()  — optional, gated by config.outputFormats
```

- `core/` — the domain engine (fetcher/parser/pool/storage/crawler), zero CLI coupling, each module independently importable (e.g. for a future MCP tool wrapper) — don't couple internals to `commands/`.
- `core/pool.ts` — `runPool(items, concurrency, handler)`: minimal concurrency-limited worker pool (cursor-based, no external deps). Used to fan out URL processing.
- `core/crawler.ts` — `discoverListingUrls()`: finds candidate article URLs from a listing page + its pagination (`rel=next`/text/URL-pattern detection); noise is expected and self-corrects via `ParseError` when `processUrls` actually scrapes each candidate.
- `config.ts` — `ScraperConfig` type + `defaultConfig` (fallback values, baked into the binary). `loadConfig()` reads `config.json` from cwd at runtime and merges it over the defaults — this is what keeps the compiled binary portable, since selectors/concurrency/etc. can be changed without a rebuild.
- `core/storage.ts` — `Storage.init()` loads `output/visited.json` on startup so callers can filter out already-processed URLs, making reruns resumable. Successful scrapes append to `output/articles.jsonl`; failures append to `output/failed.jsonl` with the failure reason.
- Each `commands/*.ts` file exports a pure `resolve*Run()` (no console output, directly unit-testable) and a thin `run*Command(argv)` (argv parsing + console output, delegates to `resolve*Run` and `pipeline.ts`).

## Key notes

- Extraction is auto (`@extractus/article-extractor`, readability heuristic) by default — `config.selectors` is an **optional per-field override** (title/content/author/date), not a required or default-baked selector set. Use it only when the heuristic picks the wrong element on a given site.
- `delayMs` in config is a per-worker delay between requests, intended to be polite to target servers — don't remove without reason.
- Resume behavior depends on `output/visited.json` being kept in sync; `Storage.saveArticle` persists it after every successful save (not batched).
- `output/discovered-urls.txt` (from `crawl`) is a diagnostic audit trail, not a ledger — overwritten every `crawl` run, unrelated to resume/dedup (`visited.json` still handles that).
