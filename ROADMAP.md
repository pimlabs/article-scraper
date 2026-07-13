# Roadmap

High-level milestones. Each feature/work item gets defined as an OpenSpec change (`openspec/changes/<name>/`) when it's ready to build — see `AGENTS.md` / `.claude/commands/opsx/`.

## M1 — Stable core (current)

Goal: reliable single-machine scraper with resumable, config-driven runs.

- [x] Worker pool + retry/backoff fetcher
- [x] Auto-extraction (readability heuristic, `@extractus/article-extractor`) as the default engine, `config.selectors` as optional per-field override — see `openspec/changes/archive/2026-07-10-adopt-article-extractor/`
- [x] JSONL output + resumable dedup (`visited.json`)
- [x] External `config.json` (portable compiled binary, no rebuild to change target site)
- [x] Lint/format (Biome), test scaffold (`bun:test`), CI
- [x] Markdown export (`outputFormats: ["jsonl", "markdown"]`) — see `openspec/changes/archive/2026-07-10-add-markdown-export/`
- [x] Subcommand-based CLI (`scrape` subcommand, `node:util` parseArgs, shared `pipeline.ts`) — see `openspec/changes/archive/2026-07-10-restructure-cli-subcommands/`
- [x] Module-first pipeline (no console I/O in `pipeline.ts`/`resolveScrapeRun`, injectable reporting callbacks) — see `openspec/changes/archive/2026-07-10-decouple-cli-io/`
- [x] Listing/category page crawl + pagination discovery (`crawl` subcommand) — see `openspec/changes/archive/2026-07-13-add-listing-crawl/`
- [x] `src/core/` reorganization + fetcher/pool/storage test coverage — see `openspec/changes/archive/2026-07-13-restructure-core-module-tests/`
- [ ] First tagged release (`v0.1.0`) — status: not started

## M2 — Public release under pimlabs

Goal: publish to GitHub under the pimlabs org with a working release pipeline.

- [ ] GitHub repo under pimlabs, CI on push/PR — status: not started
- [ ] Release workflow: build binary + attach to GitHub Release on tag push — status: proposed
- [ ] SECURITY.md baseline — status: proposed

## Backlog (not scheduled)

- DOCX export (`outputFormats`)
- PDF export (`outputFormats`)
- MCP tool wrapper around `src/core/` (modules already designed standalone for this)
