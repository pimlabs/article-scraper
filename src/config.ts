export type OutputFormat = "jsonl" | "markdown";

const KNOWN_OUTPUT_FORMATS: OutputFormat[] = ["jsonl", "markdown"];

export interface ScraperConfig {
  /** Jumlah worker paralel. Kamu yang atur sesuai kekuatan target server. */
  concurrency: number;
  /** Timeout per request (ms) */
  timeoutMs: number;
  /** Maksimal retry per URL kalau gagal */
  maxRetries: number;
  /** Delay antar request PER WORKER (ms), untuk sopan ke server target */
  delayMs: number;
  /** User-Agent yang dikirim */
  userAgent: string;
  /** File output hasil scraping (JSONL, 1 artikel per baris) */
  outputFile: string;
  /** File untuk menyimpan URL yang sudah pernah diproses (dedup) */
  visitedFile: string;
  /** File untuk mencatat URL yang gagal setelah semua retry habis */
  failedFile: string;
  /**
   * Override manual per-field, opsional. Default (kosong) = auto-extract
   * (readability heuristic) tanpa perlu tuning selector sama sekali. Isi
   * field ini cuma kalau auto-extract salah pilih elemen di situs tertentu.
   */
  selectors: {
    title?: string;
    content?: string;
    author?: string;
    date?: string;
  };
  /** Format output yang mau ditulis per artikel. "jsonl" (ledger, selalu jalan) aktif default. */
  outputFormats: OutputFormat[];
  /** Pengaturan buat subcommand `crawl` (discovery listing page + pagination). */
  crawl: {
    /** Batas jumlah halaman listing yang di-traverse per crawl run. */
    maxPages: number;
  };
}

export const defaultConfig: ScraperConfig = {
  concurrency: 5,
  timeoutMs: 15_000,
  maxRetries: 3,
  delayMs: 500,
  userAgent: "Mozilla/5.0 (compatible; ArticleScraper/1.0)",
  outputFile: "output/articles.jsonl",
  visitedFile: "output/visited.json",
  failedFile: "output/failed.jsonl",
  selectors: {},
  outputFormats: ["jsonl"],
  crawl: { maxPages: 5 },
};

/**
 * Load config dari file eksternal (default: config.json di cwd), di-merge
 * di atas defaultConfig. File ini yang boleh diedit user tanpa sentuh kode —
 * penting supaya binary hasil `bun run build` tetap portable (ganti target
 * situs tidak perlu rebuild).
 */
export async function loadConfig(path = "config.json"): Promise<ScraperConfig> {
  const file = Bun.file(path);
  if (!(await file.exists())) {
    return defaultConfig;
  }

  const overrides = (await file.json()) as Partial<ScraperConfig>;

  if (overrides.outputFormats) {
    const valid = overrides.outputFormats.filter((f) => {
      const ok = KNOWN_OUTPUT_FORMATS.includes(f);
      if (!ok)
        console.warn(
          `config.json: outputFormats value tidak dikenal, di-skip: "${f}"`,
        );
      return ok;
    });
    overrides.outputFormats = valid;
  }

  return {
    ...defaultConfig,
    ...overrides,
    selectors: { ...defaultConfig.selectors, ...overrides.selectors },
    crawl: { ...defaultConfig.crawl, ...overrides.crawl },
  };
}
