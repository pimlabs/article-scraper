import { describe, expect, test } from "bun:test";
import { rm } from "node:fs/promises";
import { resolveCrawlRun } from "./crawl";

const LISTING_HTML = `
<html><body>
  <a href="/artikel-a">Artikel A</a>
  <a href="/artikel-b">Artikel B</a>
</body></html>
`;

function withMockFetch<T>(
  impl: typeof fetch,
  fn: () => Promise<T>,
): Promise<T> {
  const original = globalThis.fetch;
  globalThis.fetch = impl;
  return fn().finally(() => {
    globalThis.fetch = original;
  });
}

describe("resolveCrawlRun", () => {
  test("discovers candidate URLs and applies maxPages/concurrency overrides", async () => {
    try {
      const { config, discovered, urls } = await withMockFetch(
        (async () =>
          new Response(LISTING_HTML, { status: 200 })) as typeof fetch,
        () => resolveCrawlRun("https://example.com/category/artikel", 1, 7),
      );

      expect(discovered.sort()).toEqual(
        [
          "https://example.com/artikel-a",
          "https://example.com/artikel-b",
        ].sort(),
      );
      expect(urls.sort()).toEqual(discovered.sort());
      expect(config.crawl.maxPages).toBe(1);
      expect(config.concurrency).toBe(7);
    } finally {
      await rm("output", { recursive: true, force: true });
    }
  });

  test("no overrides falls back to config defaults", async () => {
    try {
      const { config } = await withMockFetch(
        (async () =>
          new Response(LISTING_HTML, { status: 200 })) as typeof fetch,
        () => resolveCrawlRun("https://example.com/category/artikel"),
      );

      expect(config.crawl.maxPages).toBeGreaterThan(0);
      expect(config.concurrency).toBeGreaterThan(0);
    } finally {
      await rm("output", { recursive: true, force: true });
    }
  });

  test("already-visited discovered URLs are excluded from urls but kept in discovered", async () => {
    try {
      const first = await withMockFetch(
        (async () =>
          new Response(LISTING_HTML, { status: 200 })) as typeof fetch,
        () => resolveCrawlRun("https://example.com/category/artikel", 1),
      );
      const alreadyVisited = first.discovered[0] as string;
      await Bun.write(
        first.config.visitedFile,
        JSON.stringify([alreadyVisited]),
      );

      const second = await withMockFetch(
        (async () =>
          new Response(LISTING_HTML, { status: 200 })) as typeof fetch,
        () => resolveCrawlRun("https://example.com/category/artikel", 1),
      );

      expect(second.discovered).toContain(alreadyVisited);
      expect(second.urls).not.toContain(alreadyVisited);
    } finally {
      await rm("output", { recursive: true, force: true });
    }
  });
});
