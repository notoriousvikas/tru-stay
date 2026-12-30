interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const MAX_ENTRIES = 250;
const store = new Map<string, CacheEntry<unknown>>();

export function serverCacheGet<T>(key: string): T | null {
  const entry = store.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    store.delete(key);
    return null;
  }
  return entry.value as T;
}

export function serverCacheSet<T>(key: string, value: T, ttlMs: number): void {
  if (store.size >= MAX_ENTRIES) {
    // Evict oldest expired entries first, then oldest entry
    const now = Date.now();
    for (const [k, v] of store.entries()) {
      if (v.expiresAt <= now) store.delete(k);
    }
    if (store.size >= MAX_ENTRIES) {
      const firstKey = store.keys().next().value;
      if (firstKey) store.delete(firstKey);
    }
  }
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function serverCacheInvalidatePrefix(prefix: string): void {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}

export function serverCacheClear(): void {
  store.clear();
}
