import type { ScraperConfig } from "./config";
import { FetchError, fetchWithRetry } from "./core/fetcher";
import { ParseError, parseArticle } from "./core/parser";
import { runPool } from "./core/pool";
import type { Storage } from "./core/storage";
import { exportMarkdown } from "./exporters/markdown";

export interface ProcessUrlsCallbacks {
  /** Dipanggil tiap 1 URL selesai (sukses/gagal). done+failed===total di panggilan terakhir. */
  onProgress?(done: number, failed: number, total: number): void;
  /** Dipanggil tiap 1 URL gagal, sebelum onProgress buat URL yang sama. */
  onError?(url: string, reason: string): void;
}

/**
 * Fetch + parse + simpan tiap URL lewat worker pool. Infra bersama, dipake
 * semua command yang perlu scrape daftar URL (scrape, crawl, dst) — jangan
 * duplikasi loop ini per command. Gak ada I/O langsung (console/stdout) di
 * sini — pure orchestration, reporting lewat callback biar bisa dipake tanpa
 * terminal (mis. MCP tool wrapper nanti).
 */
export async function processUrls(
  urls: string[],
  config: ScraperConfig,
  storage: Storage,
  { onProgress, onError }: ProcessUrlsCallbacks = {},
): Promise<void> {
  let done = 0;
  let failed = 0;

  await runPool(urls, config.concurrency, async (url) => {
    try {
      const html = await fetchWithRetry(url, config);
      const article = await parseArticle(url, html, config);
      await storage.saveArticle(article);
      if (config.outputFormats.includes("markdown")) {
        await exportMarkdown(article, config);
      }
      done++;
    } catch (err) {
      failed++;
      const reason =
        err instanceof FetchError || err instanceof ParseError
          ? err.message
          : String(err);
      await storage.saveFailed(url, reason);
      onError?.(url, reason);
    } finally {
      onProgress?.(done, failed, urls.length);
    }

    // delay sopan antar request per worker
    if (config.delayMs > 0) {
      await new Promise((r) => setTimeout(r, config.delayMs));
    }
  });
}
