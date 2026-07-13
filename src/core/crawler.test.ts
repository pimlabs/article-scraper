import { describe, expect, test } from "bun:test";
import {
  buildNumberedPageUrls,
  extractSameOriginLinks,
  findNextPageUrl,
  isPaginationUrl,
} from "./crawler";

describe("isPaginationUrl", () => {
  test("path-based pagination", () => {
    expect(
      isPaginationUrl("https://example.com/category/artikel/page/3/"),
    ).toBe(true);
    expect(isPaginationUrl("https://example.com/category/artikel/page/3")).toBe(
      true,
    );
  });

  test("query-based pagination", () => {
    expect(isPaginationUrl("https://example.com/category/artikel?page=3")).toBe(
      true,
    );
    expect(
      isPaginationUrl("https://example.com/category/artikel?paged=3"),
    ).toBe(true);
  });

  test("plain article URL is not pagination", () => {
    expect(isPaginationUrl("https://example.com/some-article-title")).toBe(
      false,
    );
    expect(isPaginationUrl("https://example.com/homepage-design")).toBe(false);
  });
});

describe("extractSameOriginLinks", () => {
  const baseUrl = "https://example.com/category/artikel";

  test("includes same-origin article links, dedupes", () => {
    const html = `
      <html><body>
        <a href="/artikel-a">A</a>
        <a href="/artikel-b">B</a>
        <a href="/artikel-a">A again</a>
        <a href="https://example.com/artikel-c">C absolute</a>
      </body></html>
    `;
    const links = extractSameOriginLinks(html, baseUrl);
    expect(links.sort()).toEqual(
      [
        "https://example.com/artikel-a",
        "https://example.com/artikel-b",
        "https://example.com/artikel-c",
      ].sort(),
    );
  });

  test("excludes non-article link kinds", () => {
    const html = `
      <html><body>
        <a href="mailto:foo@example.com">Mail</a>
        <a href="tel:+1234567890">Tel</a>
        <a href="javascript:void(0)">JS</a>
        <a href="#section">Fragment only</a>
        <a href="https://other-site.com/page">Cross origin</a>
        <a href="/category/artikel/page/2/">Pagination</a>
        <a href="/artikel-valid">Valid</a>
      </body></html>
    `;
    const links = extractSameOriginLinks(html, baseUrl);
    expect(links).toEqual(["https://example.com/artikel-valid"]);
  });
});

describe("findNextPageUrl", () => {
  const baseUrl = "https://example.com/category/artikel";

  test("link rel=next in head", () => {
    const html = `<html><head><link rel="next" href="/category/artikel/page/2/"></head><body></body></html>`;
    expect(findNextPageUrl(html, baseUrl)).toBe(
      "https://example.com/category/artikel/page/2/",
    );
  });

  test("a rel=next in body", () => {
    const html = `<html><body><a rel="next" href="/category/artikel/page/2/">Next</a></body></html>`;
    expect(findNextPageUrl(html, baseUrl)).toBe(
      "https://example.com/category/artikel/page/2/",
    );
  });

  test("text-based fallback", () => {
    const html = `<html><body><a href="/category/artikel/page/2/">Berikutnya</a></body></html>`;
    expect(findNextPageUrl(html, baseUrl)).toBe(
      "https://example.com/category/artikel/page/2/",
    );
  });

  test("no next found returns null", () => {
    const html = `<html><body><a href="/artikel-a">Artikel A</a></body></html>`;
    expect(findNextPageUrl(html, baseUrl)).toBeNull();
  });
});

describe("buildNumberedPageUrls", () => {
  test("path-based pattern generates page 2..N", () => {
    const pages = buildNumberedPageUrls(
      "https://example.com/category/artikel/page/1/",
      4,
    );
    expect(pages).toEqual([
      "https://example.com/category/artikel/page/2/",
      "https://example.com/category/artikel/page/3/",
      "https://example.com/category/artikel/page/4/",
    ]);
  });

  test("query-based pattern generates page 2..N", () => {
    const pages = buildNumberedPageUrls(
      "https://example.com/category/artikel?page=1",
      3,
    );
    expect(pages).toEqual([
      "https://example.com/category/artikel?page=2",
      "https://example.com/category/artikel?page=3",
    ]);
  });

  test("non-numbered URL returns null", () => {
    expect(
      buildNumberedPageUrls("https://example.com/category/artikel", 5),
    ).toBeNull();
  });
});
