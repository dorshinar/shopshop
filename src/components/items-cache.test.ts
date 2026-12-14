import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createOptimisticId,
  ITEMS_CACHE_STORAGE_KEY,
  parseCachedItems,
  readCachedItems,
  writeCachedItems,
} from "./items-cache.ts";
import type { OptimisticItem } from "./optimistic-items.ts";

const sampleItems: OptimisticItem[] = [
  { id: "1", name: "Apples", checked: false, recurring: true },
  { id: "2", name: "Bread", checked: true, recurring: false },
];

void describe("items-cache", async () => {
  await it("parses valid cached item arrays and strips unknown keys", () => {
    const raw = JSON.stringify([
      { id: "1", name: "Milk", checked: false, recurring: true, extra: 123 },
    ]);
    assert.deepEqual(parseCachedItems(raw), [
      { id: "1", name: "Milk", checked: false, recurring: true },
    ]);
  });

  await it("returns null for empty, malformed, or invalid cached payloads", () => {
    assert.equal(parseCachedItems(null), null);
    assert.equal(parseCachedItems(""), null);
    assert.equal(parseCachedItems("not-json"), null);
    assert.equal(parseCachedItems("{}"), null);
    assert.equal(
      parseCachedItems(
        JSON.stringify([
          { id: "", name: "Milk", checked: false, recurring: false },
        ]),
      ),
      null,
    );
    assert.equal(
      parseCachedItems(
        JSON.stringify([
          { id: "1", name: "Milk", checked: "no", recurring: false },
        ]),
      ),
      null,
    );
  });

  await it("round-trips items through storage and swallows storage errors", () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, value: string) => {
        map.set(key, value);
      },
    };

    writeCachedItems(sampleItems, storage);
    assert.ok(map.has(ITEMS_CACHE_STORAGE_KEY));
    assert.deepEqual(readCachedItems(storage), sampleItems);

    const brokenStorage = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("quota");
      },
    };

    assert.doesNotThrow(() => writeCachedItems(sampleItems, brokenStorage));
    assert.equal(readCachedItems(brokenStorage), null);
  });

  await it("creates unique optimistic IDs", () => {
    const first = createOptimisticId();
    const second = createOptimisticId();
    assert.ok(first.startsWith("optimistic-"));
    assert.ok(second.startsWith("optimistic-"));
    assert.notEqual(first, second);
  });
});
