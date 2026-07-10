import { runScrapeCommand } from "./commands/scrape";

function printUsage(): void {
  console.log(
    [
      "Usage: article-scraper <command> [options]",
      "",
      "Commands:",
      "  scrape [urls-file] [-c|--concurrency N]   Scrape articles from a list of URLs (default: urls.txt)",
      "",
      "  -h, --help                                Show this help",
    ].join("\n"),
  );
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);

  if (cmd === "-h" || cmd === "--help") {
    printUsage();
    process.exit(0);
  }

  if (!cmd) {
    printUsage();
    process.exit(1);
  }

  switch (cmd) {
    case "scrape":
      await runScrapeCommand(rest);
      break;
    default:
      console.error(`Command tidak dikenal: "${cmd}"\n`);
      printUsage();
      process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
