import * as cheerio from "cheerio";
import type { ScraperConfig } from "../config";
import { fetchWithRetry } from "./fetcher";
import { runPool } from "./pool";

const PATH_PAGE_RE = /\/page\/(\d+)\/?(?=$|\?)/i;
const QUERY_PAGE_RE = /([?&])(page|paged)=(\d+)/i;
const NON_HTTP_HREF_RE = /^(mailto|tel|javascript):/i;
const NEXT_TEXT_RE = /^(next|berikutnya|»|›|>)$/i;

/** True kalau URL berbentuk link pagination (`/page/3/`, `?page=3`, `?paged=3`). */
export function isPaginationUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return PATH_PAGE_RE.test(u.pathname) || QUERY_PAGE_RE.test(u.search);
  } catch {
    return false;
  }
}

/**
 * Kumpulin kandidat link artikel: same-origin, bukan mailto/tel/javascript/
 * fragment-only, bukan link pagination. Sengaja gak presisi (semua same-origin
 * link keikut) — noise-nya self-correct pas parseArticle nolak halaman yang
 * bukan artikel (ParseError).
 */
export function extractSameOriginLinks(
  html: string,
  baseUrl: string,
): string[] {
  const $ = cheerio.load(html);
  const base = new URL(baseUrl);
  const found = new Set<string>();

  $("a[href]").each((_, el) => {
    const href = $(el).attr("href")?.trim();
    if (!href || href.startsWith("#") || NON_HTTP_HREF_RE.test(href)) return;

    let resolved: URL;
    try {
      resolved = new URL(href, base);
    } catch {
      return;
    }

    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") return;
    if (resolved.origin !== base.origin) return;
    if (isPaginationUrl(resolved.toString())) return;

    resolved.hash = "";
    found.add(resolved.toString());
  });

  return [...found];
}

/** rel=next (link/a) dulu, fallback teks anchor "next"/"berikutnya"/dst. Null kalau gak ketemu. */
export function findNextPageUrl(html: string, baseUrl: string): string | null {
  const $ = cheerio.load(html);
  const base = new URL(baseUrl);

  const resolve = (href: string | undefined): string | null => {
    if (!href) return null;
    try {
      return new URL(href, base).toString();
    } catch {
      return null;
    }
  };

  const fromLinkTag = resolve($('link[rel="next"]').attr("href"));
  if (fromLinkTag) return fromLinkTag;

  const fromRelAttr = resolve($('a[rel="next"]').attr("href"));
  if (fromRelAttr) return fromRelAttr;

  let fromText: string | null = null;
  $("a[href]").each((_, el) => {
    if (fromText) return;
    if (NEXT_TEXT_RE.test($(el).text().trim())) {
      fromText = resolve($(el).attr("href"));
    }
  });

  return fromText;
}

/**
 * Kalau referenceUrl punya pola halaman bernomor (`/page/N/` atau
 * `?page=N`/`?paged=N`), generate URL halaman 2..maxPages dengan substitusi
 * nomor. Null kalau referenceUrl gak match pola manapun.
 */
export function buildNumberedPageUrls(
  referenceUrl: string,
  maxPages: number,
): string[] | null {
  const u = new URL(referenceUrl);

  if (PATH_PAGE_RE.test(u.pathname)) {
    const pages: string[] = [];
    for (let n = 2; n <= maxPages; n++) {
      const next = new URL(referenceUrl);
      next.pathname = u.pathname.replace(PATH_PAGE_RE, `/page/${n}/`);
      pages.push(next.toString());
    }
    return pages;
  }

  const queryMatch = u.search.match(QUERY_PAGE_RE);
  if (queryMatch) {
    const paramName = queryMatch[2] as string;
    const pages: string[] = [];
    for (let n = 2; n <= maxPages; n++) {
      const next = new URL(referenceUrl);
      next.searchParams.set(paramName, String(n));
      pages.push(next.toString());
    }
    return pages;
  }

  return null;
}

/**
 * Discover kandidat URL artikel dari listing page + paginationnya, sampai
 * config.crawl.maxPages. Pagination bernomor -> fetch halaman 2..N paralel
 * lewat worker pool. Pagination cursor-based (rel=next tanpa pola nomor) ->
 * sequential, gak bisa diparalel krn next URL gak diketahui sebelum halaman
 * sekarang di-fetch.
 */
export async function discoverListingUrls(
  listingUrl: string,
  config: ScraperConfig,
): Promise<string[]> {
  const { maxPages } = config.crawl;
  const candidates = new Set<string>();

  const page1Html = await fetchWithRetry(listingUrl, config);
  for (const link of extractSameOriginLinks(page1Html, listingUrl))
    candidates.add(link);

  if (maxPages <= 1) {
    return [...candidates];
  }

  const nextPageUrl = findNextPageUrl(page1Html, listingUrl);
  const numberedPages =
    buildNumberedPageUrls(listingUrl, maxPages) ??
    (nextPageUrl ? buildNumberedPageUrls(nextPageUrl, maxPages) : null);

  if (numberedPages) {
    await runPool(numberedPages, config.concurrency, async (pageUrl) => {
      try {
        const html = await fetchWithRetry(pageUrl, config);
        for (const link of extractSameOriginLinks(html, pageUrl))
          candidates.add(link);
      } catch {
        // halaman gak ada (lewat halaman terakhir sebenernya) atau fetch gagal — skip
      }
      if (config.delayMs > 0) {
        await new Promise((r) => setTimeout(r, config.delayMs));
      }
    });
  } else if (nextPageUrl) {
    let currentUrl: string | null = nextPageUrl;
    let pageCount = 2;

    while (currentUrl && pageCount <= maxPages) {
      let html: string;
      try {
        html = await fetchWithRetry(currentUrl, config);
      } catch {
        break;
      }

      for (const link of extractSameOriginLinks(html, currentUrl))
        candidates.add(link);
      currentUrl = findNextPageUrl(html, currentUrl);
      pageCount++;

      if (config.delayMs > 0) {
        await new Promise((r) => setTimeout(r, config.delayMs));
      }
    }
  }

  return [...candidates];
}
