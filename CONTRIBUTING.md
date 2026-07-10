# Contributing

## Setup

```bash
bun install
```

## Menjalankan scraper

```bash
bun run src/index.ts urls.txt 5
```

## Struktur kode

Lihat [CLAUDE.md](CLAUDE.md) untuk arsitektur lengkap (pipeline fetcher → parser → storage, worker pool, config).

## Alur kontribusi

1. Fork/branch dari `main`.
2. Buat perubahan. Jaga tiap modul (`fetcher.ts`, `parser.ts`, `pool.ts`, `storage.ts`) tetap bisa diimport berdiri sendiri — jangan couple ke `index.ts`.
3. Test manual dengan jalanin scraper terhadap beberapa URL sebelum submit.
4. Commit dengan pesan jelas, jelasin *kenapa* kalau perubahan tidak obvious.
5. Buka pull request ke `main`.

Belum ada test suite atau linter otomatis di repo ini — review manual jadi andalan sampai itu ditambahkan.

## Melaporkan bug

Sertakan: URL/selector yang dipakai, pesan error, dan isi relevan dari `output/failed.jsonl` kalau ada.
