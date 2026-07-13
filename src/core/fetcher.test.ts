import { describe, expect, test } from "bun:test";
import { defaultConfig } from "../config";
import { FetchError, fetchWithRetry } from "./fetcher";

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

describe("fetchWithRetry", () => {
  test("succeeds on first attempt", async () => {
    const config = { ...defaultConfig, maxRetries: 2, timeoutMs: 1000 };

    const text = await withMockFetch(
      (async () => new Response("hello", { status: 200 })) as typeof fetch,
      () => fetchWithRetry("https://example.com/a", config),
    );

    expect(text).toBe("hello");
  });

  test("succeeds after a transient failure", async () => {
    let attempts = 0;
    const config = { ...defaultConfig, maxRetries: 2, timeoutMs: 1000 };

    const text = await withMockFetch(
      (async () => {
        attempts++;
        if (attempts === 1) return new Response("", { status: 500 });
        return new Response("recovered", { status: 200 });
      }) as typeof fetch,
      () => fetchWithRetry("https://example.com/a", config),
    );

    expect(text).toBe("recovered");
    expect(attempts).toBe(2);
  });

  test("throws FetchError with cause after exhausting all retries", async () => {
    const config = { ...defaultConfig, maxRetries: 1, timeoutMs: 1000 };

    await expect(
      withMockFetch(
        (async () =>
          new Response("", {
            status: 404,
            statusText: "Not Found",
          })) as typeof fetch,
        () => fetchWithRetry("https://example.com/missing", config),
      ),
    ).rejects.toBeInstanceOf(FetchError);
  });

  test("timeout aborts and is treated as a failed attempt", async () => {
    const config = { ...defaultConfig, maxRetries: 0, timeoutMs: 20 };

    await expect(
      withMockFetch(
        (async (_url: string, opts?: RequestInit) => {
          return new Promise<Response>((_resolve, reject) => {
            opts?.signal?.addEventListener("abort", () =>
              reject(new Error("aborted")),
            );
          });
        }) as typeof fetch,
        () => fetchWithRetry("https://example.com/slow", config),
      ),
    ).rejects.toBeInstanceOf(FetchError);
  });
});
