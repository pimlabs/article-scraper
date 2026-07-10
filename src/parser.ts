import * as cheerio from "cheerio";
import type { ScraperConfig } from "./config";

export interface Article {
  url: string;
  title: string;
  content: string;
  contentHtml: string;
  author?: string;
  date?: string;
  scrapedAt: string;
}

/**
 * Extract field artikel dari HTML mentah pakai CSS selector di config.
 * Sesuaikan config.selectors dengan struktur HTML situs targetmu.
 */
export function parseArticle(
  url: string,
  html: string,
  config: ScraperConfig,
): Article {
  const $ = cheerio.load(html);
  const { title, content, author, date } = config.selectors;

  return {
    url,
    title: $(title).first().text().trim(),
    content: $(content).first().text().trim().replace(/\s+/g, " "),
    contentHtml: $(content).first().html() ?? "",
    author: author ? $(author).first().text().trim() || undefined : undefined,
    date: date
      ? ($(date).first().attr("datetime") ?? $(date).first().text().trim()) ||
        undefined
      : undefined,
    scrapedAt: new Date().toISOString(),
  };
}
