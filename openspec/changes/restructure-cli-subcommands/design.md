## Context

`index.ts` currently does everything: argv parsing (`process.argv[2]`/`[3]` as urls-file/concurrency), config loading, URL loading, `Storage` setup, and the worker-pool scrape loop, all in one `main()`. `add-listing-crawl` (planned) was going to add a second mode via `process.argv[2] === "crawl"`. This change front-runs that by establishing a proper subcommand shape, modeled on the same single-entrypoint-plus-subcommands pattern used in `pimlabs/brewmaster` (a prior project: `brewmaster profile <list|create|edit>`, `brewmaster deps show <pkg>`, etc.) — familiar shape, adapted from bash to TypeScript.

## Goals / Non-Goals

**Goals:**
- Subcommand dispatch (`scrape`, later `crawl`) with per-subcommand flags via `node:util`'s `parseArgs` — no new dependency (Bun ships `node:util`).
- Extract the shared worker-pool loop into standalone `pipeline.ts` so `crawl` (next change) can reuse it without depending on `commands/scrape.ts`.
- Preserve `bun start` as the common-case entry point (updated `package.json` script), even though the underlying invocation now requires a subcommand.
- Basic usage/help output (`-h`/`--help`, and on missing/unknown subcommand) — cheap, and the value proposition ("clear commands over positional guessing") is undercut without it.

**Non-Goals:**
- No full-blown CLI framework (`commander`, `yargs`, `cac`) — `parseArgs` covers this project's needs (few subcommands, few flags each) without adding a dependency.
- No config namespacing overhaul (`config.scrape.*` / `config.crawl.*` for every field) — fields genuinely shared across subcommands (`concurrency`, `timeoutMs`, `delayMs`, `outputFormats`, `selectors`) stay flat on `ScraperConfig`; only truly subcommand-specific settings (already-planned `config.crawl.maxPages`) get their own key. Revisit only if a third subcommand shows real field collisions.
- No backward-compatible shim for the old positional invocation (`bun run src/index.ts urls.txt 5`) — pre-1.0, already established precedent of clean breaks over compat shims (see `adopt-article-extractor`).

## Decisions

**1. `index.ts` becomes dispatch-only; each subcommand is its own module under `src/commands/`.**
Keeps `index.ts` small and stable as subcommands are added — adding `crawl` later means adding one file + one `switch` case, not touching the scrape logic. Matches CLAUDE.md's existing principle of keeping modules independently importable.

**2. `node:util`'s `parseArgs` over a third-party CLI library.**
Zero new dependency (already ships with Bun/Node), and this project's flag surface is small (`-c/--concurrency` today, maybe 2-3 more per command later) — a full framework's extra features (auto-generated help trees, config file loading, plugin systems) aren't needed and would be dead weight in the compiled binary.

**3. `processUrls(urls, config, storage)` extracted to `src/pipeline.ts`, not left inside `commands/scrape.ts`.**
If it stayed in `scrape.ts`, `crawl.ts` would have to import a command module to get shared infrastructure — inverts the intended dependency direction (commands should depend on infra, not on each other). `pipeline.ts` sits alongside `fetcher.ts`/`parser.ts`/`storage.ts` as shared infra that any command can use.

**4. Subcommand is a required first argument; no default/implicit subcommand.**
Explicit over implicit — `bun run src/index.ts scrape urls.txt` is unambiguous, whereas defaulting a bare urls-file argument to "assume scrape" reintroduces the same positional-guessing problem this change removes. The common case stays convenient because `package.json`'s `start` script bakes in `scrape`: `bun start` still just works.

**5. Concurrency moves from a bare positional to `-c`/`--concurrency`.**
Consistent with `parseArgs`-style flags generally, and leaves the positional slot free for the thing each subcommand actually varies (urls-file for `scrape`, listing-url for `crawl`) without an ambiguous "second positional might be a number" rule.

## Risks / Trade-offs

- **[Risk] Breaks any existing external script/alias invoking the old positional form.** Mitigation: `package.json`'s `start` script absorbs the common case; documented as **BREAKING** in `CHANGELOG.md`; project isn't tagged/released yet (no external consumers to break in practice, per `ROADMAP.md`'s "first tagged release" still being unstarted).
- **[Trade-off] One more directory level (`src/commands/`) for what's currently a single-file CLI.** Accepted — the alternative (growing `index.ts`'s `main()` with more `if (argv[2] === ...)` branches) is exactly the pattern this change exists to avoid.

## Migration Plan

None (no persisted data affected). `add-listing-crawl`'s task list needs a small in-place edit (still unimplemented, not yet archived) to add `crawl` as a `commands/crawl.ts` handler routed from the new dispatcher instead of the positional hack it was originally scoped around — done as part of this change's tasks, not a separate migration step.
