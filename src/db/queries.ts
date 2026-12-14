import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "./db";
import { items as itemsTable, type Item } from "./schema";

export const ITEMS_CACHE_TAG = "shopping-items";

export async function getItems(): Promise<Item[]> {
  "use cache: remote";
  cacheLife("max");
  cacheTag(ITEMS_CACHE_TAG);

  return getDb().select().from(itemsTable).orderBy(itemsTable.name);
}
