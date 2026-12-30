"use client";

interface Entry {
  data: unknown;
  expiresAt: number;
}

const memoryCache = new Map<string, Entry>();
const inflight = new Map<string, Promise<unknown>>();
const prefetchedUrls = new Set<string>();

/**
 * Fetches JSON with client-side TTL caching and in-flight deduplication.
 * Prevents laggy duplicate fetches when switching between tabs or revisiting views.
 */
export async function cachedFetchJson<T>(url: string, ttlMs = 45_000): Promise<T> {
  const now = Date.now();
  const cached = memoryCache.get(url);
  if (cached && cached.expiresAt > now) {
    return cached.data as T;
  }

  const existing = inflight.get(url);
  if (existing) {
    return existing as Promise<T>;
  }

  const req = fetch(url)
    .then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as T;
      memoryCache.set(url, { data: json, expiresAt: Date.now() + ttlMs });
      return json;
    })
    .finally(() => {
      inflight.delete(url);
    });

  inflight.set(url, req);
  return req;
}

/**
 * Silently warms the client cache when the user hovers a link or card.
 * Deduplicated per URL so hovering repeatedly costs zero extra requests.
 */
export function prefetchJsonOnHover(url: string, ttlMs = 60_000): void {
  if (typeof window === "undefined") return;
  const cached = memoryCache.get(url);
  if (cached && cached.expiresAt > Date.now()) return;
  if (prefetchedUrls.has(url)) return;
  prefetchedUrls.add(url);
  void cachedFetchJson(url, ttlMs).catch(() => {
    prefetchedUrls.delete(url);
  });
}

export function clearClientCache(): void {
  memoryCache.clear();
  prefetchedUrls.clear();
}
