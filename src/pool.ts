/**
 * Worker pool sederhana: jalankan `handler` untuk tiap item di `items`,
 * dibatasi maksimal `concurrency` job berjalan bersamaan.
 */
export async function runPool<T>(
  items: T[],
  concurrency: number,
  handler: (item: T, index: number) => Promise<void>,
): Promise<void> {
  let cursor = 0;

  async function worker() {
    while (cursor < items.length) {
      const index = cursor++;
      await handler(items[index]!, index);
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    worker,
  );
  await Promise.all(workers);
}
