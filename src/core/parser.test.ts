import { describe, expect, test } from "bun:test";
import { defaultConfig } from "../config";
import { ParseError, parseArticle } from "./parser";

const REALISTIC_HTML = `
<html>
  <head>
    <title>Judul Artikel Uji Coba</title>
    <meta name="author" content="Budi Santoso">
    <meta name="date" content="2026-01-01T00:00:00Z">
  </head>
  <body>
    <nav><a href="/">Home</a><a href="/about">About</a></nav>
    <article>
      <h1>Judul Artikel Uji Coba</h1>
      <p>Paragraf pertama berisi konten yang cukup panjang untuk melewati ambang batas minimum karakter yang dipakai algoritma readability heuristic saat menentukan apakah suatu halaman benar-benar berisi artikel yang valid untuk diekstrak secara otomatis.</p>
      <p>Paragraf kedua menambahkan lebih banyak detail supaya total karakter konten jelas berada di atas dua ratus karakter, termasuk beberapa kalimat tambahan yang menjelaskan konteks lebih lanjut soal topik yang sedang dibahas dalam artikel ini.</p>
      <p>Paragraf ketiga menutup artikel dengan sedikit kesimpulan, memastikan struktur artikel punya cukup banyak teks dan paragraf supaya heuristik ekstraksi mengenalinya sebagai konten utama halaman, bukan navigasi atau elemen lain di sekitarnya.</p>
    </article>
    <footer>Copyright 2026</footer>
  </body>
</html>
`;

const TOO_SHORT_HTML = "<html><body><h1>Judul</h1><p>Isi.</p></body></html>";

describe("parseArticle (auto-extraction)", () => {
  test("extracts title, content, author, and date with no selectors configured", async () => {
    const article = await parseArticle(
      "https://example.com/a",
      REALISTIC_HTML,
      defaultConfig,
    );

    expect(article.url).toBe("https://example.com/a");
    expect(article.title.length).toBeGreaterThan(0);
    expect(article.content.length).toBeGreaterThan(0);
    expect(article.contentHtml.length).toBeGreaterThan(0);
    expect(article.author).toBe("Budi Santoso");
    expect(article.date).toBe("2026-01-01T00:00:00Z");
  });

  test("single-field selector override replaces only that field", async () => {
    const config = {
      ...defaultConfig,
      selectors: { title: "h1" },
    };

    const article = await parseArticle(
      "https://example.com/b",
      REALISTIC_HTML,
      config,
    );

    expect(article.title).toBe("Judul Artikel Uji Coba");
    // author/date masih dari auto-extract, gak kena override
    expect(article.author).toBe("Budi Santoso");
    expect(article.date).toBe("2026-01-01T00:00:00Z");
  });

  test("throws ParseError when auto-extraction yields nothing usable and no override", async () => {
    await expect(
      parseArticle("https://example.com/c", TOO_SHORT_HTML, defaultConfig),
    ).rejects.toBeInstanceOf(ParseError);
  });

  test("selector override rescues an otherwise-empty extraction", async () => {
    const config = {
      ...defaultConfig,
      selectors: { title: "h1", content: "p" },
    };

    const article = await parseArticle(
      "https://example.com/d",
      TOO_SHORT_HTML,
      config,
    );

    expect(article.title).toBe("Judul");
    expect(article.content).toBe("Isi.");
  });
});
