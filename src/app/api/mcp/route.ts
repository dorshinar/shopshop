import { and, eq } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import {
  isUniqueConstraintError,
  parseItemId,
  parseItemName,
} from "@/api/validation";
import { getDb } from "@/db/db";
import { ITEMS_CACHE_TAG } from "@/db/queries";
import { items } from "@/db/schema";
import {
  createShoppingMcpHandler,
  isAuthorizedMcpRequest,
  type ShoppingMcpService,
} from "@/lib/mcp-server";

function invalidateItemsCache() {
  revalidateTag(ITEMS_CACHE_TAG, { expire: 0 });
  revalidatePath("/");
}

const shoppingService: ShoppingMcpService = {
  async listItems() {
    return getDb().select().from(items).orderBy(items.name);
  },

  async addItem(name) {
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
      console.error("MCP failed to insert item:", error);
      return { ok: false, error: "Failed to add item" };
    }
  },

  async setItemChecked(id, checked) {
    const parsedId = parseItemId(id);
    if (!parsedId.ok) {
      return parsedId;
    }

    try {
      await getDb()
        .update(items)
        .set({ checked })
        .where(eq(items.id, parsedId.value));

      invalidateItemsCache();
      return { ok: true };
    } catch (error) {
      console.error("MCP failed to update item checked status:", error);
      return { ok: false, error: "Failed to update item" };
    }
  },

  async setItemRecurring(id, recurring) {
    const parsedId = parseItemId(id);
    if (!parsedId.ok) {
      return parsedId;
    }

    try {
      await getDb()
        .update(items)
        .set({ recurring })
        .where(eq(items.id, parsedId.value));

      invalidateItemsCache();
      return { ok: true };
    } catch (error) {
      console.error("MCP failed to update recurring status:", error);
      return { ok: false, error: "Failed to update recurring status" };
    }
  },

  async renameItem(id, name) {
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
      console.error("MCP failed to rename item:", error);
      return { ok: false, error: "Failed to rename item" };
    }
  },

  async deleteItem(id) {
    const parsedId = parseItemId(id);
    if (!parsedId.ok) {
      return parsedId;
    }

    try {
      await getDb().delete(items).where(eq(items.id, parsedId.value));

      invalidateItemsCache();
      return { ok: true };
    } catch (error) {
      console.error("MCP failed to delete item:", error);
      return { ok: false, error: "Failed to delete item" };
    }
  },

  async restoreRecurring() {
    try {
      const restoredItems = await getDb()
        .update(items)
        .set({ checked: false })
        .where(and(eq(items.recurring, true), eq(items.checked, true)))
        .returning({ id: items.id });

      invalidateItemsCache();
      return { ok: true, data: restoredItems.map((item) => item.id) };
    } catch (error) {
      console.error("MCP failed to restore recurring items:", error);
      return { ok: false, error: "Failed to restore recurring items" };
    }
  },
};

const mcpHandler = createShoppingMcpHandler(shoppingService);

async function handleMcpRequest(request: Request): Promise<Response> {
  if (!isAuthorizedMcpRequest(request, process.env.MCP_API_KEY)) {
    return Response.json(
      { error: "Unauthorized" },
      { status: 401, headers: { "WWW-Authenticate": "Bearer" } },
    );
  }

  return mcpHandler(request);
}

export const GET = handleMcpRequest;
export const POST = handleMcpRequest;
export const DELETE = handleMcpRequest;
export const OPTIONS = mcpHandler;
