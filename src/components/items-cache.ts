import type { OptimisticItem } from "./optimistic-items.ts";

export const ITEMS_CACHE_STORAGE_KEY = "shopshop:items:v1";

function isValidCachedItem(value: unknown): value is OptimisticItem {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    candidate.id.length > 0 &&
    typeof candidate.name === "string" &&
    candidate.name.length > 0 &&
    typeof candidate.checked === "boolean" &&
    typeof candidate.recurring === "boolean"
  );
}

export function parseCachedItems(raw: string | null): OptimisticItem[] | null {
  if (!raw) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return null;
    }

    const validItems: OptimisticItem[] = [];
    for (const entry of parsed) {
      if (!isValidCachedItem(entry)) {
        return null;
      }
      validItems.push({
        id: entry.id,
        name: entry.name,
        checked: entry.checked,
        recurring: entry.recurring,
      });
    }

    return validItems;
  } catch {
    return null;
  }
}

let lastRawSnapshot: string | null | undefined;
let lastParsedSnapshot: OptimisticItem[] | null = null;

export function getCachedItemsSnapshot(
  storage?: Pick<Storage, "getItem"> | null,
): OptimisticItem[] | null {
  try {
    const target =
      storage ??
      (typeof window !== "undefined" ? window.localStorage : undefined);
    if (!target) {
      return null;
    }

    const raw = target.getItem(ITEMS_CACHE_STORAGE_KEY);
    if (storage === undefined && raw === lastRawSnapshot) {
      return lastParsedSnapshot;
    }

    const parsed = parseCachedItems(raw);
    if (storage === undefined) {
      lastRawSnapshot = raw;
      lastParsedSnapshot = parsed;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function readCachedItems(
  storage?: Pick<Storage, "getItem"> | null,
): OptimisticItem[] | null {
  return getCachedItemsSnapshot(storage);
}

export function getServerCachedItemsSnapshot(): OptimisticItem[] | null {
  return null;
}

export function subscribeCachedItems(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  function handleStorage(event: StorageEvent) {
    if (event.key === null || event.key === ITEMS_CACHE_STORAGE_KEY) {
      onStoreChange();
    }
  }

  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener("storage", handleStorage);
  };
}

export function writeCachedItems(
  items: readonly OptimisticItem[],
  storage?: Pick<Storage, "setItem"> | null,
): void {
  try {
    const target =
      storage ??
      (typeof window !== "undefined" ? window.localStorage : undefined);
    if (!target) {
      return;
    }
    const serialized = JSON.stringify(items);
    target.setItem(ITEMS_CACHE_STORAGE_KEY, serialized);
    if (storage === undefined) {
      lastRawSnapshot = serialized;
      lastParsedSnapshot = items.map((item) => ({
        id: item.id,
        name: item.name,
        checked: item.checked,
        recurring: item.recurring,
      }));
    }
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function createOptimisticId(): string {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return `optimistic-${globalThis.crypto.randomUUID()}`;
  }

  return `optimistic-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
