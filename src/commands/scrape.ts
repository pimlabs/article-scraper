import { parseArgs } from "node:util";
import { loadConfig } from "../config";
import { processUrls } from "../pipeline";
import { Storage } from "../storage";

async function loadUrls(path: string): Promise<string[]> {
  const text = await Bun.file(path).text();
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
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

  const base = await loadConfig();
  const config = {
    ...base,
    concurrency: values.concurrency
      ? Number(values.concurrency)
      : base.concurrency,
  };

  const allUrls = await loadUrls(urlsPath);
  const storage = new Storage(config);
  await storage.init();

  const urls = allUrls.filter((u) => !storage.isVisited(u));

  console.log(
    `Total URL: ${allUrls.length} | Sudah selesai sebelumnya: ${allUrls.length - urls.length} | Akan diproses: ${urls.length}`,
  );
  console.log(`Concurrency: ${config.concurrency} worker\n`);

  await processUrls(urls, config, storage);
}
