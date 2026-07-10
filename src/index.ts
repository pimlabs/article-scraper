import { loadConfig } from "./config";
import { exportMarkdown } from "./exporters/markdown";
import { FetchError, fetchWithRetry } from "./fetcher";
import { ParseError, parseArticle } from "./parser";
import { runPool } from "./pool";
import { Storage } from "./storage";

async function loadUrls(path: string): Promise<string[]> {
  const text = await Bun.file(path).text();
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

async function main() {
  // --- Ambil argumen CLI ---
  // Usage: bun run src/index.ts urls.txt [concurrency]
  const urlsPath = process.argv[2] ?? "urls.txt";
  const concurrencyArg = process.argv[3];

  const base = await loadConfig();
  const config = {
    ...base,
    concurrency: concurrencyArg ? Number(concurrencyArg) : base.concurrency,
  };

  const allUrls = await loadUrls(urlsPath);
  const storage = new Storage(config);
  await storage.init();

  const urls = allUrls.filter((u) => !storage.isVisited(u));

  console.log(
    `Total URL: ${allUrls.length} | Sudah selesai sebelumnya: ${allUrls.length - urls.length} | Akan diproses: ${urls.length}`,
  );
  console.log(`Concurrency: ${config.concurrency} worker\n`);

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

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
