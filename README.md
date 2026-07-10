# Article Scraper (Bun + TypeScript)

Scraper artikel paralel untuk situs statis, dengan worker pool, retry, dan dedup otomatis.

## Setup

```bash
bun install
```

## Pakai

1. Isi `urls.txt` dengan daftar URL artikel (1 URL per baris).
2. Sesuaikan CSS selector di `config.json` (bagian `selectors`) dengan struktur HTML situs targetmu — title, content, author, date. File ini dibaca saat runtime, jadi tidak perlu rebuild kalau ganti target situs.
3. Jalankan:

```bash
bun start
```

Default: `urls.txt` + concurrency dari `config.json`. Override lewat argumen: `bun start urls-lain.txt 10` (`10` = jumlah worker paralel, override sementara tanpa ubah file).

Kalau `config.json` tidak ada, scraper jalan pakai default bawaan di `src/config.ts`.

## Output

- `output/articles.jsonl` — hasil scraping, 1 artikel per baris (JSON), selalu ditulis (source of truth, dipakai buat resume)
- `output/failed.jsonl` — URL yang gagal setelah semua retry, beserta alasannya
- `output/visited.json` — tracking URL yang sudah diproses, dipakai untuk **resume** kalau proses terhenti (jalankan ulang command yang sama, URL yang sudah selesai otomatis di-skip)
- `output/md/<slug>-<hash>.md` — opsional, 1 file Markdown per artikel (frontmatter + heading + isi). Aktifkan lewat `outputFormats` di `config.json`:

  ```json
  "outputFormats": ["jsonl", "markdown"]
  ```

  Konversi HTML→Markdown best-effort (pakai `turndown`) — kualitasnya tergantung kerapian HTML situs sumber. Export Markdown gagal (mis. disk penuh) tidak bikin artikel dianggap gagal — tetap tercatat sukses di JSONL, cuma warning di log.

## Build jadi single binary

```bash
bun run build
# hasil: dist/article-scraper
```

Binary ini bisa dipindah ke mesin lain tanpa perlu install Bun/Node — cocok buat deploy atau dijadikan basis MCP server nanti.

## Struktur

```
src/
├── config.ts    # semua pengaturan: concurrency, timeout, retry, selector
├── fetcher.ts   # fetch + timeout + retry + backoff
├── parser.ts    # extract field artikel pakai cheerio
├── pool.ts      # worker pool (concurrency control)
├── storage.ts   # simpan hasil (JSONL) + dedup tracking
└── index.ts     # entry point / CLI
```

Tiap fungsi terpisah per file dengan tanggung jawab jelas — kalau nanti mau dibungkus jadi MCP tool, tinggal import `fetchWithRetry` + `parseArticle` ke dalam tool handler MCP tanpa ubah logic inti.
