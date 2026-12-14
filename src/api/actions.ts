"use server";

import { getDb } from "@/db/db";
import { ITEMS_CACHE_TAG } from "@/db/queries";
import { items } from "@/db/schema";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import {
  isUniqueConstraintError,
  parseItemId,
  parseItemIds,
  parseItemName,
} from "./validation";

export type ActionResult<T = void> =
  | (T extends void ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: string };

function invalidateItemsCache() {
  updateTag(ITEMS_CACHE_TAG);
  revalidatePath("/");
}

export async function insertItem(name: string): Promise<ActionResult> {
  const parsed = parseItemName(name);
  if (!parsed.ok) {
    return parsed;
  }

  try {
    await getDb()
      .insert(items)
      .values({ name: parsed.value })
      .onConflictDoUpdate({ target: items.name, set: { checked: false } });

    invalidateItemsCache();
    return { ok: true };
  } catch (error) {
    console.error("Failed to insert item:", error);
    return { ok: false, error: "Failed to add item" };
  }
}

export async function updateRecurring(
  id: string,
  recurring: boolean,
): Promise<ActionResult> {
  const parsedId = parseItemId(id);
  if (!parsedId.ok) {
    return parsedId;
  }

  if (typeof recurring !== "boolean") {
    return { ok: false, error: "Invalid recurring value" };
  }

  try {
    await getDb()
      .update(items)
      .set({ recurring })
      .where(eq(items.id, parsedId.value));

    invalidateItemsCache();
    return { ok: true };
  } catch (error) {
    console.error("Failed to update recurring status:", error);
    return { ok: false, error: "Failed to update recurring status" };
  }
}

export async function deleteItem(id: string): Promise<ActionResult> {
  const parsedId = parseItemId(id);
  if (!parsedId.ok) {
    return parsedId;
  }

  try {
    await getDb().delete(items).where(eq(items.id, parsedId.value));

    invalidateItemsCache();
    return { ok: true };
  } catch (error) {
    console.error("Failed to delete item:", error);
    return { ok: false, error: "Failed to delete item" };
  }
}

export async function checkItem(
  id: string,
  checked: boolean,
): Promise<ActionResult> {
  const parsedId = parseItemId(id);
  if (!parsedId.ok) {
    return parsedId;
  }

  if (typeof checked !== "boolean") {
    return { ok: false, error: "Invalid checked value" };
  }

  try {
    await getDb()
      .update(items)
      .set({ checked })
      .where(eq(items.id, parsedId.value));

    invalidateItemsCache();
    return { ok: true };
  } catch (error) {
    console.error("Failed to update item checked status:", error);
    return { ok: false, error: "Failed to update item" };
  }
}

export async function updateName(
  id: string,
  name: string,
): Promise<ActionResult> {
  const parsedId = parseItemId(id);
  if (!parsedId.ok) {
    return parsedId;
  }

  const parsedName = parseItemName(name);
  if (!parsedName.ok) {
    return parsedName;
  }

  try {
    await getDb()
      .update(items)
      .set({ name: parsedName.value })
      .where(eq(items.id, parsedId.value));

    invalidateItemsCache();
    return { ok: true };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { ok: false, error: `"${parsedName.value}" already exists` };
    }
    console.error("Failed to rename item:", error);
    return { ok: false, error: "Failed to rename item" };
  }
}

export async function restoreRecurring(): Promise<ActionResult<string[]>> {
  try {
    const restoredItems = await getDb()
      .update(items)
      .set({ checked: false })
      .where(and(eq(items.recurring, true), eq(items.checked, true)))
      .returning({ id: items.id });

    invalidateItemsCache();
    return { ok: true, data: restoredItems.map((item) => item.id) };
  } catch (error) {
    console.error("Failed to restore recurring items:", error);
    return { ok: false, error: "Failed to restore recurring items" };
  }
}

export async function undoRestoreRecurring(
  itemIds: string[],
): Promise<ActionResult> {
  const parsedIds = parseItemIds(itemIds);
  if (!parsedIds.ok) {
    return parsedIds;
  }

  if (parsedIds.value.length === 0) {
    return { ok: true };
  }

  try {
    await getDb()
      .update(items)
      .set({ checked: true })
      .where(inArray(items.id, parsedIds.value));

    invalidateItemsCache();
    return { ok: true };
  } catch (error) {
    console.error("Failed to undo restore recurring items:", error);
    return { ok: false, error: "Failed to undo restore" };
  }
}
