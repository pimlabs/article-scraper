import { parseArgs } from "node:util";
import { loadConfig, type ScraperConfig } from "../config";
import { discoverListingUrls } from "../core/crawler";
import { Storage } from "../core/storage";
import { processUrls } from "../pipeline";

export interface CrawlRun {
  config: ScraperConfig;
  /** URL yang belum divisit, siap diproses. */
  urls: string[];
  /** Semua kandidat hasil discovery, sebelum difilter visited. */
  discovered: string[];
  storage: Storage;
}

/**
 * Resolve config + discovery listing/pagination + visited-filter. Gak ada
 * I/O ke console — bisa dipanggil dari mana aja, sama kayak resolveScrapeRun.
 */
export async function resolveCrawlRun(
  listingUrl: string,
  maxPagesOverride?: number,
  concurrencyOverride?: number,
): Promise<CrawlRun> {
  const base = await loadConfig();
  const config = {
    ...base,
    concurrency: concurrencyOverride ?? base.concurrency,
    crawl: {
      ...base.crawl,
      maxPages: maxPagesOverride ?? base.crawl.maxPages,
    },
  };

  const discovered = await discoverListingUrls(listingUrl, config);
  await Bun.write(
    "output/discovered-urls.txt",
    discovered.join("\n") + (discovered.length > 0 ? "\n" : ""),
  );

  const storage = new Storage(config);
  await storage.init();
  const urls = discovered.filter((u) => !storage.isVisited(u));

  return { config, urls, discovered, storage };
}

/** Usage: article-scraper crawl <listing-url> [-m|--max-pages N] [-c|--concurrency N] */
export async function runCrawlCommand(argv: string[]): Promise<void> {
  const { positionals, values } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      "max-pages": { type: "string", short: "m" },
      concurrency: { type: "string", short: "c" },
    },
  });

  const listingUrl = positionals[0];
  if (!listingUrl) {
    console.error(
      "Usage: article-scraper crawl <listing-url> [-m|--max-pages N] [-c|--concurrency N]",
    );
    process.exit(1);
  }

  const maxPagesOverride = values["max-pages"]
    ? Number(values["max-pages"])
    : undefined;
  const concurrencyOverride = values.concurrency
    ? Number(values.concurrency)
    : undefined;

  const { config, urls, discovered, storage } = await resolveCrawlRun(
    listingUrl,
    maxPagesOverride,
    concurrencyOverride,
  );

  console.log(
    `Ditemukan ${discovered.length} kandidat URL -> output/discovered-urls.txt`,
  );
  console.log(
    `Total kandidat: ${discovered.length} | Sudah selesai sebelumnya: ${discovered.length - urls.length} | Akan diproses: ${urls.length}`,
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
