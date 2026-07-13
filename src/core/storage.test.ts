import { describe, expect, test } from "bun:test";
import { rm } from "node:fs/promises";
import { defaultConfig } from "../config";
import type { Article } from "./parser";
import { Storage } from "./storage";

const sampleArticle: Article = {
  url: "https://example.com/a",
  title: "Judul",
  content: "Isi artikel",
  contentHtml: "<p>Isi artikel</p>",
  author: "Budi",
  date: "2026-01-01T00:00:00Z",
  scrapedAt: "2026-01-01T00:00:00Z",
};

describe("Storage", () => {
  test("saveArticle appends JSONL and marks the URL visited", async () => {
    const config = {
      ...defaultConfig,
      outputFile: "output/test-storage-1/articles.jsonl",
      visitedFile: "output/test-storage-1/visited.json",
      failedFile: "output/test-storage-1/failed.jsonl",
    };
    const storage = new Storage(config);
    await storage.init();

    try {
      expect(storage.isVisited(sampleArticle.url)).toBe(false);

      await storage.saveArticle(sampleArticle);

      expect(storage.isVisited(sampleArticle.url)).toBe(true);

      const lines = (await Bun.file(config.outputFile).text())
        .trim()
        .split("\n");
      expect(lines.length).toBe(1);
      expect(JSON.parse(lines[0] as string).url).toBe(sampleArticle.url);
    } finally {
      await rm("output/test-storage-1", { recursive: true, force: true });
    }
  });

  test("saveFailed appends a JSONL record with url/reason/failedAt", async () => {
    const config = {
      ...defaultConfig,
      outputFile: "output/test-storage-2/articles.jsonl",
      visitedFile: "output/test-storage-2/visited.json",
      failedFile: "output/test-storage-2/failed.jsonl",
    };
    const storage = new Storage(config);
    await storage.init();

    try {
      await storage.saveFailed("https://example.com/broken", "404 Not Found");

      const lines = (await Bun.file(config.failedFile).text())
        .trim()
        .split("\n");
      const record = JSON.parse(lines[0] as string);
      expect(record.url).toBe("https://example.com/broken");
      expect(record.reason).toBe("404 Not Found");
      expect(typeof record.failedAt).toBe("string");
    } finally {
      await rm("output/test-storage-2", { recursive: true, force: true });
    }
  });

  test("resume: a second Storage instance recognizes previously-saved URLs as visited", async () => {
    const config = {
      ...defaultConfig,
      outputFile: "output/test-storage-3/articles.jsonl",
      visitedFile: "output/test-storage-3/visited.json",
      failedFile: "output/test-storage-3/failed.jsonl",
    };

    try {
      const first = new Storage(config);
      await first.init();
      await first.saveArticle(sampleArticle);

      const second = new Storage(config);
      await second.init();

      expect(second.isVisited(sampleArticle.url)).toBe(true);
      expect(second.isVisited("https://example.com/never-scraped")).toBe(false);
    } finally {
      await rm("output/test-storage-3", { recursive: true, force: true });
    }
  });
});
