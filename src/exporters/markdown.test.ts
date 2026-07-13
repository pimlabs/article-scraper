import { describe, expect, test } from "bun:test";
import { rm } from "node:fs/promises";
import { defaultConfig } from "../config";
import type { Article } from "../core/parser";
import { exportMarkdown, hashUrl, slugify } from "./markdown";

describe("slugify", () => {
  test("lowercases and replaces spaces/punctuation with dashes", () => {
    expect(slugify("Hello, World!")).toBe("hello-world");
  });

  test("strips diacritics", () => {
    expect(slugify("Café Über Naïve")).toBe("cafe-uber-naive");
  });

  test("truncates long titles to ~80 chars", () => {
    const long = "a".repeat(200);
    expect(slugify(long).length).toBeLessThanOrEqual(80);
  });

  test("falls back to 'untitled' for empty/symbol-only titles", () => {
    expect(slugify("???")).toBe("untitled");
  });
});

describe("hashUrl", () => {
  test("is deterministic for the same URL", () => {
    const url = "https://example.com/a";
    expect(hashUrl(url)).toBe(hashUrl(url));
  });

  test("differs for different URLs", () => {
    expect(hashUrl("https://example.com/a")).not.toBe(
      hashUrl("https://example.com/b"),
    );
  });

  test("returns 8 hex chars", () => {
    expect(hashUrl("https://example.com/a")).toMatch(/^[0-9a-f]{8}$/);
  });
});

describe("exportMarkdown", () => {
  test("writes frontmatter, heading, and converted body", async () => {
    const config = {
      ...defaultConfig,
      outputFile: "output/test-md/articles.jsonl",
    };
    const article: Article = {
      url: "https://example.com/a",
      title: "Judul Artikel",
      content: "Isi paragraf pertama Isi bold",
      contentHtml:
        "<h2>Sub Judul</h2><p>Isi paragraf <strong>pertama</strong></p><ul><li>Isi bold</li></ul>",
      author: "Budi",
      date: "2026-01-01T00:00:00Z",
      scrapedAt: "2026-01-01T00:00:00Z",
    };

    await exportMarkdown(article, config);

    const filename = `${slugify(article.title)}-${hashUrl(article.url)}.md`;
    const file = Bun.file(`output/test-md/md/${filename}`);
    const text = await file.text();

    expect(text).toContain('url: "https://example.com/a"');
    expect(text).toContain('author: "Budi"');
    expect(text).toContain("# Judul Artikel");
    expect(text).toContain("## Sub Judul");
    expect(text).toContain("**pertama**");

    await rm("output/test-md", { recursive: true, force: true });
  });
});
