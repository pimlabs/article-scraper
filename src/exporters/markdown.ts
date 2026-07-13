import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import TurndownService from "turndown";
import type { ScraperConfig } from "../config";
import type { Article } from "../core/parser";

const turndown = new TurndownService({
  headingStyle: "atx",
  bulletListMarker: "-",
});

/** lowercase, ASCII-fold, non-alphanumeric -> "-", truncate ~80 char. */
export function slugify(title: string): string {
  const slug = title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");

  return slug || "untitled";
}

/** 8 hex char pertama dari SHA-256 URL, buat cegah filename collision antar artikel. */
export function hashUrl(url: string): string {
  return new Bun.CryptoHasher("sha256").update(url).digest("hex").slice(0, 8);
}

function toFrontmatter(article: Article): string {
  const field = (key: string, value: string) =>
    `${key}: ${JSON.stringify(value)}`;
  return [
    "---",
    field("url", article.url),
    field("author", article.author ?? ""),
    field("date", article.date ?? ""),
    field("scrapedAt", article.scrapedAt),
    "---",
  ].join("\n");
}

/**
 * Render satu artikel jadi file .md di <dirname(config.outputFile)>/md/.
 * Gagal nulis file di-log sbg warning, tidak throw — artikel udah sukses
 * tersimpan di JSONL, kegagalan export tidak boleh bikin URL masuk failed.jsonl.
 */
export async function exportMarkdown(
  article: Article,
  config: ScraperConfig,
): Promise<void> {
  try {
    const mdDir = join(dirname(config.outputFile), "md");
    const filename = `${slugify(article.title)}-${hashUrl(article.url)}.md`;
    const body = turndown.turndown(article.contentHtml);
    const fileContent = `${toFrontmatter(article)}\n\n# ${article.title}\n\n${body}\n`;

    await mkdir(mdDir, { recursive: true });
    await Bun.write(join(mdDir, filename), fileContent);
  } catch (err) {
    console.warn(`Gagal export markdown untuk ${article.url}: ${err}`);
  }
}
