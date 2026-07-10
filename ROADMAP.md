# Roadmap

High-level milestones. Each feature/work item gets defined as an OpenSpec change (`openspec/changes/<name>/`) when it's ready to build — see `AGENTS.md` / `.claude/commands/opsx/`.

## M1 — Stable core (current)

Goal: reliable single-machine scraper with resumable, config-driven runs.

- [x] Worker pool + retry/backoff fetcher
- [x] Cheerio-based selector extraction
- [x] JSONL output + resumable dedup (`visited.json`)
- [x] External `config.json` (portable compiled binary, no rebuild to change target site)
- [ ] Lint/format (Biome), test scaffold (`bun:test`), CI — status: proposed
- [ ] First tagged release (`v0.1.0`) — status: not started

## M2 — Public release under pimlabs

Goal: publish to GitHub under the pimlabs org with a working release pipeline.

- [ ] GitHub repo under pimlabs, CI on push/PR — status: not started
- [ ] Release workflow: build binary + attach to GitHub Release on tag push — status: proposed
- [ ] SECURITY.md baseline — status: proposed

## Backlog (not scheduled)

- MCP tool wrapper around `fetchWithRetry` + `parseArticle` (modules already designed standalone for this)
