# Article Scraper (Bun + TypeScript)

Scraper artikel paralel untuk situs statis, dengan worker pool, retry, dan dedup otomatis.

## Setup

```bash
bun install
```

## Pakai

1. Isi `urls.txt` dengan daftar URL artikel (1 URL per baris).
2. Jalankan:

```bash
bun start
```

`bun start` = `bun run src/index.ts scrape` (subcommand `scrape`, urls-file default `urls.txt`). Override urls-file + concurrency lewat argumen: `bun run src/index.ts scrape urls-lain.txt -c 10` (`-c`/`--concurrency` = jumlah worker paralel, override sementara tanpa ubah `config.json`).

Kalau `config.json` tidak ada, scraper jalan pakai default bawaan di `src/config.ts`.

### Extraction: auto, tanpa config

Title/content/author/date diambil otomatis pakai readability heuristic (`@extractus/article-extractor`) — gak perlu setting CSS selector per situs, langsung jalan lintas situs. Kalau heuristik salah pilih elemen di situs tertentu, override manual per-field lewat `config.json`:

```json
"selectors": {
  "title": "h3.page-title",
  "content": ".entry-content"
}
```

Field yang gak diisi tetap pakai hasil auto-extract; cuma field yang di-override yang kepake CSS selector manual. Kalau title/content tetep kosong setelah auto-extract + override (mis. bukan halaman artikel), URL dicatat di `output/failed.jsonl`, bukan disimpen sbg baris JSONL kosong.

### Crawl dari listing page (gak perlu urls.txt manual)

Kalau mau scrape semua artikel di 1 halaman kategori/listing (termasuk pagination-nya), pake subcommand `crawl`:

```bash
bun run src/index.ts crawl https://situs.com/category/artikel
# override max halaman listing yang ditelusuri (default 5) + concurrency
bun run src/index.ts crawl https://situs.com/category/artikel -m 3 -c 10
```

Cara kerja: fetch halaman listing (+ pagination-nya, auto-detect `rel=next`/teks "next"/"berikutnya"/pola URL `?page=N` atau `/page/N/`, sampai `config.crawl.maxPages`), kumpulin semua link same-origin sbg kandidat artikel (ditulis ke `output/discovered-urls.txt` buat audit), lalu kandidat itu diproses lewat pipeline scrape yang sama kayak subcommand `scrape` — link yang ternyata bukan artikel otomatis kena tolak (`ParseError` → `failed.jsonl`), gak perlu presisi pas discovery.

## Output

- `output/articles.jsonl` — hasil scraping, 1 artikel per baris (JSON), selalu ditulis (source of truth, dipakai buat resume)
- `output/failed.jsonl` — URL yang gagal setelah semua retry, beserta alasannya
- `output/visited.json` — tracking URL yang sudah diproses, dipakai untuk **resume** kalau proses terhenti (jalankan ulang command yang sama, URL yang sudah selesai otomatis di-skip)
- `output/md/<slug>-<hash>.md` — opsional, 1 file Markdown per artikel (frontmatter + heading + isi). Aktifkan lewat `outputFormats` di `config.json`:

  ```json
  "outputFormats": ["jsonl", "markdown"]
  ```

  Konversi HTML→Markdown best-effort (pakai `turndown`) — kualitasnya tergantung kerapian HTML situs sumber. Export Markdown gagal (mis. disk penuh) tidak bikin artikel dianggap gagal — tetap tercatat sukses di JSONL, cuma warning di log.
- `output/discovered-urls.txt` — khusus subcommand `crawl`, daftar kandidat URL artikel hasil discovery (ditimpa tiap run `crawl`, bukan ledger — cuma buat audit).

## Build jadi single binary

```bash
bun run build
# hasil: dist/article-scraper
```

Binary ini bisa dipindah ke mesin lain tanpa perlu install Bun/Node — cocok buat deploy atau dijadikan basis MCP server nanti.

## Struktur

```
src/
├── index.ts          # CLI entry: subcommand dispatch (scrape, crawl)
├── pipeline.ts        # processUrls() — worker-pool loop, dipakai semua command
├── config.ts          # semua pengaturan: concurrency, timeout, retry, selector
├── commands/
│   ├── scrape.ts      # subcommand scrape: parseArgs, load urls.txt, jalanin pipeline
│   └── crawl.ts       # subcommand crawl: discovery listing+pagination, lalu jalanin pipeline yang sama
├── core/              # domain engine, gak ada CLI coupling — importable standalone (mis. buat MCP tool)
│   ├── fetcher.ts      # fetch + timeout + retry + backoff
│   ├── parser.ts       # auto-extract artikel (readability) + override selector opsional
│   ├── pool.ts         # worker pool (concurrency control)
│   ├── storage.ts      # simpan hasil (JSONL) + dedup tracking
│   └── crawler.ts      # discoverListingUrls() — link discovery + pagination detection
└── exporters/
    └── markdown.ts     # export .md opsional
```

Tiap fungsi terpisah per file dengan tanggung jawab jelas — kalau nanti mau dibungkus jadi MCP tool, tinggal import langsung dari `core/` (mis. `fetchWithRetry` + `parseArticle`) ke dalam tool handler MCP tanpa ubah logic inti.
