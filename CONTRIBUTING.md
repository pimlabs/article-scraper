# Contributing

## Setup

```bash
bun install
```

## Menjalankan scraper

```bash
bun start
# atau eksplisit:
bun run src/index.ts scrape urls.txt -c 5
bun run src/index.ts crawl https://situs.com/category/artikel -m 3
```

## Struktur kode

Lihat [CLAUDE.md](CLAUDE.md) untuk arsitektur lengkap (dispatcher → commands → pipeline → core engine, worker pool, config).

## Alur kontribusi

1. Fork/branch dari `main`.
2. Buat perubahan. Jaga tiap modul di `src/core/` (`fetcher.ts`, `parser.ts`, `pool.ts`, `storage.ts`, `crawler.ts`) tetap bisa diimport berdiri sendiri — jangan couple ke `commands/`. Command handler (`commands/*.ts`) idealnya kepisah jadi `resolve*Run()` (pure, no console I/O) + `run*Command()` (argv + console, CLI shell) — lihat `commands/scrape.ts`/`commands/crawl.ts` sbg contoh.
3. Jalankan `bun run lint` dan `bun test` sebelum submit — semua modul di `src/core/` dan `src/commands/` punya test co-located (`*.test.ts`), tambahin test buat perubahan baru.
4. Commit dengan pesan jelas, jelasin *kenapa* kalau perubahan tidak obvious.
5. Buka pull request ke `main`.

## Melaporkan bug

Sertakan: URL/selector yang dipakai, pesan error, dan isi relevan dari `output/failed.jsonl` kalau ada.
