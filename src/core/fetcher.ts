import type { ScraperConfig } from "../config";

export class FetchError extends Error {
  constructor(
    message: string,
    public url: string,
    public cause?: unknown,
  ) {
    super(message);
    this.name = "FetchError";
  }
}

/**
 * Fetch satu URL dengan timeout + retry + exponential backoff.
 * Melempar FetchError kalau semua percobaan gagal.
 */
export async function fetchWithRetry(
  url: string,
  config: ScraperConfig,
): Promise<string> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), config.timeoutMs);

    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { "User-Agent": config.userAgent },
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }

      return await res.text();
    } catch (err) {
      lastError = err;
      // exponential backoff sebelum retry berikutnya, kecuali percobaan terakhir
      if (attempt < config.maxRetries) {
        const backoff = 500 * 2 ** attempt;
        await new Promise((r) => setTimeout(r, backoff));
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new FetchError(
    `Gagal fetch setelah ${config.maxRetries + 1} percobaan`,
    url,
    lastError,
  );
}
