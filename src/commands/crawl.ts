import { parseArgs } from "node:util";
import { loadConfig } from "../config";
import { discoverListingUrls } from "../core/crawler";
import { Storage } from "../core/storage";
import { processUrls } from "../pipeline";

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

  const base = await loadConfig();
  const config = {
    ...base,
    concurrency: values.concurrency
      ? Number(values.concurrency)
      : base.concurrency,
    crawl: {
      ...base.crawl,
      maxPages: values["max-pages"]
        ? Number(values["max-pages"])
        : base.crawl.maxPages,
    },
  };

  console.log(`Discovery: ${listingUrl} (maxPages: ${config.crawl.maxPages})`);
  const discovered = await discoverListingUrls(listingUrl, config);
  await Bun.write(
    "output/discovered-urls.txt",
    discovered.join("\n") + (discovered.length > 0 ? "\n" : ""),
  );
  console.log(
    `Ditemukan ${discovered.length} kandidat URL -> output/discovered-urls.txt`,
  );

  const storage = new Storage(config);
  await storage.init();
  const urls = discovered.filter((u) => !storage.isVisited(u));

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
