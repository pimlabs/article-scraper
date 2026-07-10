import { describe, expect, test } from "bun:test";
import { rm } from "node:fs/promises";
import { resolveScrapeRun } from "./scrape";

describe("resolveScrapeRun", () => {
  test("loads urls-file, filters visited (none yet), applies concurrency override", async () => {
    const urlsPath = "test-resolve-scrape-urls.txt";
    await Bun.write(urlsPath, "https://example.com/a\nhttps://example.com/b\n");

    try {
      const { config, urls, totalUrls } = await resolveScrapeRun(urlsPath, 7);

      expect(totalUrls).toBe(2);
      expect(urls).toEqual(["https://example.com/a", "https://example.com/b"]);
      expect(config.concurrency).toBe(7);
    } finally {
      await rm(urlsPath, { force: true });
      await rm("output", { recursive: true, force: true });
    }
  });

  test("no concurrency override falls back to config default", async () => {
    const urlsPath = "test-resolve-scrape-urls-2.txt";
    await Bun.write(urlsPath, "https://example.com/a\n");

    try {
      const { config } = await resolveScrapeRun(urlsPath);
      expect(config.concurrency).toBeGreaterThan(0);
    } finally {
      await rm(urlsPath, { force: true });
      await rm("output", { recursive: true, force: true });
    }
  });
});
