import { extractFromHtml } from "@extractus/article-extractor";
import * as cheerio from "cheerio";
import type { ScraperConfig } from "../config";

export interface Article {
  url: string;
  title: string;
  content: string;
  contentHtml: string;
  author?: string;
  date?: string;
  scrapedAt: string;
}

export class ParseError extends Error {
  constructor(
    message: string,
    public url: string,
    public cause?: unknown,
  ) {
    super(message);
    this.name = "ParseError";
  }
}

/**
 * Extract artikel dari HTML mentah. Default: auto-extract (readability
 * heuristic, @extractus/article-extractor) tanpa config apapun — jalan
 * lintas situs tanpa perlu tuning selector. config.selectors override
 * per-field kalau auto-extract salah pilih elemen di situs tertentu.
 *
 * Throw ParseError kalau title/content tetep kosong setelah auto-extract +
 * override — dicatat sbg failed, bukan disimpen sbg artikel kosong.
 */
export async function parseArticle(
  url: string,
  html: string,
  config: ScraperConfig,
): Promise<Article> {
  const $ = cheerio.load(html);
  const {
    title: titleSel,
    content: contentSel,
    author: authorSel,
    date: dateSel,
  } = config.selectors;

  const extracted = await extractFromHtml(html, url);

  const title = titleSel
    ? $(titleSel).first().text().trim()
    : (extracted?.title ?? "").trim();
  const contentHtml = contentSel
    ? ($(contentSel).first().html() ?? "")
    : (extracted?.content ?? "");
  const author = authorSel
    ? $(authorSel).first().text().trim() || undefined
    : extracted?.author || undefined;
  const date = dateSel
    ? ($(dateSel).first().attr("datetime") ??
        $(dateSel).first().text().trim()) ||
      undefined
    : extracted?.published || undefined;

  const content = cheerio.load(contentHtml).text().trim().replace(/\s+/g, " ");

  if (!title || !content) {
    throw new ParseError("Gagal extract artikel (title/content kosong)", url);
  }

  return {
    url,
    title,
    content,
    contentHtml,
    author,
    date,
    scrapedAt: new Date().toISOString(),
  };
}
