import { mkdir, appendFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { Article } from "./parser";
import type { ScraperConfig } from "./config";

export class Storage {
  private visited = new Set<string>();

  constructor(private config: ScraperConfig) {}

  /** Load progress sebelumnya (kalau ada) supaya bisa resume, tidak fetch ulang URL yang sudah selesai. */
  async init() {
    await mkdir(dirname(this.config.outputFile), { recursive: true });

    const visitedFile = Bun.file(this.config.visitedFile);
    if (await visitedFile.exists()) {
      const list: string[] = await visitedFile.json();
      this.visited = new Set(list);
    }
  }

  isVisited(url: string): boolean {
    return this.visited.has(url);
  }

  async saveArticle(article: Article) {
    await appendLine(this.config.outputFile, JSON.stringify(article));
    this.visited.add(article.url);
    await this.persistVisited();
  }

  async saveFailed(url: string, reason: string) {
    await appendLine(
      this.config.failedFile,
      JSON.stringify({ url, reason, failedAt: new Date().toISOString() })
    );
  }

  private async persistVisited() {
    await Bun.write(
      this.config.visitedFile,
      JSON.stringify([...this.visited])
    );
  }
}

async function appendLine(path: string, line: string) {
  await mkdir(dirname(path), { recursive: true });
  await appendFile(path, line + "\n", "utf-8");
}
