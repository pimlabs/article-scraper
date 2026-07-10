# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
bun install                        # install deps
bun run src/index.ts urls.txt 5    # run scraper: <urls-file> <concurrency>
bun run build                      # compile to standalone binary: dist/article-scraper
```

No test suite or linter is configured in this repo yet.

## Architecture

Bun + TypeScript CLI scraper. Pipeline per URL, run through a worker pool:

```
index.ts (CLI entry, loads urls.txt, runs pool)
  -> fetcher.ts  fetchWithRetry()  — fetch with timeout + exponential backoff, throws FetchError
  -> parser.ts   parseArticle()    — cheerio extraction using config.selectors
  -> storage.ts  Storage class     — append JSONL + dedup tracking
```

- `pool.ts` — `runPool(items, concurrency, handler)`: minimal concurrency-limited worker pool (cursor-based, no external deps). Used to fan out URL processing.
- `config.ts` — single `ScraperConfig` object (`defaultConfig`) holds all tunables: concurrency, timeout, retries, per-worker delay, user agent, output paths, and the CSS `selectors` (title/content/author/date) that must be adjusted per target site.
- `storage.ts` — `Storage.init()` loads `output/visited.json` on startup so `index.ts` can filter out already-processed URLs, making reruns resumable. Successful scrapes append to `output/articles.jsonl`; failures append to `output/failed.jsonl` with the failure reason.
- Each module is designed to be imported standalone (e.g. `fetchWithRetry` + `parseArticle`) if this is later wrapped as an MCP tool — avoid coupling module internals to the CLI flow in `index.ts`.

## Key notes

- Selectors in `config.ts` are site-specific and must be adjusted per target (default assumes generic `h1`/`article` structure).
- `delayMs` in config is a per-worker delay between requests, intended to be polite to target servers — don't remove without reason.
- Resume behavior depends on `output/visited.json` being kept in sync; `Storage.saveArticle` persists it after every successful save (not batched).
