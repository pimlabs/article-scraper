import { parseArgs } from "node:util";
import { loadConfig, type ScraperConfig } from "../config";
import { Storage } from "../core/storage";
import { processUrls } from "../pipeline";

async function loadUrls(path: string): Promise<string[]> {
  const text = await Bun.file(path).text();
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

export interface ScrapeRun {
  config: ScraperConfig;
  /** URL yang belum divisit, siap diproses. */
  urls: string[];
  /** Total URL di urls-file, termasuk yang udah divisit sebelumnya. */
  totalUrls: number;
  storage: Storage;
}

/** Resolve config + urls-file + visited-filter. Gak ada I/O ke console — bisa dipanggil dari mana aja. */
export async function resolveScrapeRun(
  urlsPath: string,
  concurrencyOverride?: number,
): Promise<ScrapeRun> {
  const base = await loadConfig();
  const config = {
    ...base,
    concurrency: concurrencyOverride ?? base.concurrency,
  };

  const allUrls = await loadUrls(urlsPath);
  const storage = new Storage(config);
  await storage.init();

  const urls = allUrls.filter((u) => !storage.isVisited(u));

  return { config, urls, totalUrls: allUrls.length, storage };
}

/** Usage: article-scraper scrape [urls-file] [-c|--concurrency N] */
export async function runScrapeCommand(argv: string[]): Promise<void> {
  const { positionals, values } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      concurrency: { type: "string", short: "c" },
    },
  });

  const urlsPath = positionals[0] ?? "urls.txt";
  const concurrencyOverride = values.concurrency
    ? Number(values.concurrency)
    : undefined;

  const { config, urls, totalUrls, storage } = await resolveScrapeRun(
    urlsPath,
    concurrencyOverride,
  );

  console.log(
    `Total URL: ${totalUrls} | Sudah selesai sebelumnya: ${totalUrls - urls.length} | Akan diproses: ${urls.length}`,
  );
  console.log(`Concurrency: ${config.concurrency} worker\n`);

  await processUrls(urls, config, storage, {
    onProgress: (done, failed, total) => {
      process.stdout.write(
        `\rProgress: ${done + failed}/${total} (✅ ${done}  ❌ ${failed})`,
      );
    },
    onError: (url, reason) => console.error(`❌ Gagal: ${url} (${reason})`),
  });

  console.log(
    `\n\nSelesai. Hasil: ${config.outputFile} | Gagal: ${config.failedFile}`,
  );
}
