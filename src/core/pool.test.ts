import { describe, expect, test } from "bun:test";
import { runPool } from "./pool";

describe("runPool", () => {
  test("respects the concurrency limit", async () => {
    const items = Array.from({ length: 10 }, (_, i) => i);
    let current = 0;
    let peak = 0;

    await runPool(items, 3, async () => {
      current++;
      peak = Math.max(peak, current);
      await new Promise((r) => setTimeout(r, 10));
      current--;
    });

    expect(peak).toBeLessThanOrEqual(3);
  });

  test("runs every item exactly once", async () => {
    const items = ["a", "b", "c", "d", "e"];
    const seen: string[] = [];

    await runPool(items, 2, async (item) => {
      seen.push(item);
    });

    expect(seen.sort()).toEqual([...items].sort());
  });

  test("concurrency greater than item count runs exactly items.length workers", async () => {
    const items = [1, 2, 3];
    let calls = 0;

    await runPool(items, 10, async () => {
      calls++;
    });

    expect(calls).toBe(3);
  });

  test("empty items array resolves without calling handler", async () => {
    let called = false;

    await runPool([], 5, async () => {
      called = true;
    });

    expect(called).toBe(false);
  });

  test("handler throw causes runPool to reject", async () => {
    await expect(
      runPool([1, 2, 3], 2, async (item) => {
        if (item === 2) throw new Error("boom");
      }),
    ).rejects.toThrow("boom");
  });
});
