import type { ScraperConfig } from "./config";
import { exportMarkdown } from "./exporters/markdown";
import { FetchError, fetchWithRetry } from "./fetcher";
import { ParseError, parseArticle } from "./parser";
import { runPool } from "./pool";
import type { Storage } from "./storage";

/**
 * Fetch + parse + simpan tiap URL lewat worker pool. Infra bersama, dipake
 * semua command yang perlu scrape daftar URL (scrape, crawl, dst) — jangan
 * duplikasi loop ini per command.
 */
export async function processUrls(
  urls: string[],
  config: ScraperConfig,
  storage: Storage,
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
      console.error(`❌ Gagal: ${url} (${reason})`);
    } finally {
      const total = done + failed;
      process.stdout.write(
        `\rProgress: ${total}/${urls.length} (✅ ${done}  ❌ ${failed})`,
      );
    }

    // delay sopan antar request per worker
    if (config.delayMs > 0) {
      await new Promise((r) => setTimeout(r, config.delayMs));
    }
  });

  console.log(
    `\n\nSelesai. Hasil: ${config.outputFile} | Gagal: ${config.failedFile}`,
  );
}
