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
  /** CSS selector untuk field yang mau diambil dari halaman artikel */
  selectors: {
    title: string;
    content: string;
    author?: string;
    date?: string;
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
  selectors: {
    title: "h1",
    content: "article",
    author: ".author, [rel='author']",
    date: "time, .date, .published",
  },
};
