import { describe, expect, test } from "bun:test";
import { defaultConfig } from "./config";
import { parseArticle } from "./parser";

describe("parseArticle", () => {
  test("extracts title, content, author, and date via config.selectors", () => {
    const html = `
      <html>
        <body>
          <h1>Judul Artikel</h1>
          <article>Isi   artikel   dengan   spasi</article>
          <span class="author">Budi</span>
          <time datetime="2026-01-01T00:00:00Z">1 Januari 2026</time>
        </body>
      </html>
    `;

    const article = parseArticle("https://example.com/a", html, defaultConfig);

    expect(article.url).toBe("https://example.com/a");
    expect(article.title).toBe("Judul Artikel");
    expect(article.content).toBe("Isi artikel dengan spasi");
    expect(article.contentHtml).toBe("Isi   artikel   dengan   spasi");
    expect(article.author).toBe("Budi");
    expect(article.date).toBe("2026-01-01T00:00:00Z");
  });

  test("falls back to undefined when optional fields are missing", () => {
    const html =
      "<html><body><h1>Judul</h1><article>Isi</article></body></html>";

    const article = parseArticle("https://example.com/b", html, defaultConfig);

    expect(article.author).toBeUndefined();
    expect(article.date).toBeUndefined();
  });

  test("contentHtml is empty string when content selector matches nothing", () => {
    const html = "<html><body><h1>Judul</h1></body></html>";

    const article = parseArticle("https://example.com/c", html, defaultConfig);

    expect(article.content).toBe("");
    expect(article.contentHtml).toBe("");
  });
});
