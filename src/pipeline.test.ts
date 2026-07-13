import { describe, expect, test } from "bun:test";
import { rm } from "node:fs/promises";
import { defaultConfig } from "./config";
import { Storage } from "./core/storage";
import { processUrls } from "./pipeline";

const REALISTIC_HTML = `
<html>
  <head><title>Judul Uji Coba</title></head>
  <body>
    <article>
      <h1>Judul Uji Coba</h1>
      <p>Paragraf pertama berisi konten yang cukup panjang untuk melewati ambang batas minimum karakter yang dipakai algoritma readability heuristic saat menentukan apakah suatu halaman benar-benar berisi artikel yang valid untuk diekstrak secara otomatis.</p>
      <p>Paragraf kedua menambahkan lebih banyak detail supaya total karakter konten jelas berada di atas dua ratus karakter, termasuk beberapa kalimat tambahan yang menjelaskan konteks lebih lanjut soal topik yang sedang dibahas dalam artikel ini.</p>
    </article>
  </body>
</html>
`;

describe("processUrls", () => {
  test("reports progress/errors via callbacks, no console I/O required", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (url: string | URL | Request) => {
      const isBad = String(url).includes("bad");
      return new Response(isBad ? "" : REALISTIC_HTML, {
        status: isBad ? 404 : 200,
      });
    }) as typeof fetch;

    const config = {
      ...defaultConfig,
      outputFile: "output/test-pipeline/articles.jsonl",
      visitedFile: "output/test-pipeline/visited.json",
      failedFile: "output/test-pipeline/failed.jsonl",
      delayMs: 0,
      maxRetries: 0,
    };
    const storage = new Storage(config);
    await storage.init();

    const progressCalls: Array<[number, number, number]> = [];
    const errorCalls: Array<[string, string]> = [];

    try {
      await processUrls(
        ["https://example.com/good", "https://example.com/bad"],
        config,
        storage,
        {
          onProgress: (done, failed, total) =>
            progressCalls.push([done, failed, total]),
          onError: (url, reason) => errorCalls.push([url, reason]),
        },
      );
    } finally {
      globalThis.fetch = originalFetch;
      await rm("output/test-pipeline", { recursive: true, force: true });
    }

    expect(progressCalls.length).toBe(2);
    expect(progressCalls[progressCalls.length - 1]?.[2]).toBe(2);
    expect(errorCalls.length).toBe(1);
    expect(errorCalls[0]?.[0]).toBe("https://example.com/bad");
  });

  test("onProgress/onError are optional (default no-op)", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(REALISTIC_HTML, { status: 200 })) as typeof fetch;

    const config = {
      ...defaultConfig,
      outputFile: "output/test-pipeline-2/articles.jsonl",
      visitedFile: "output/test-pipeline-2/visited.json",
      failedFile: "output/test-pipeline-2/failed.jsonl",
      delayMs: 0,
    };
    const storage = new Storage(config);
    await storage.init();

    try {
      await expect(
        processUrls(["https://example.com/a"], config, storage),
      ).resolves.toBeUndefined();
    } finally {
      globalThis.fetch = originalFetch;
      await rm("output/test-pipeline-2", { recursive: true, force: true });
    }
  });
});
