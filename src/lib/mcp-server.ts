import { timingSafeEqual } from "node:crypto";
import type { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { MAX_ITEM_NAME_LENGTH } from "../api/validation.ts";
import {
  resolveShoppingItem,
  type ShoppingWebMcpActionResult,
  type ShoppingWebMcpItem,
} from "../components/shopping-webmcp.ts";

export interface ShoppingMcpService {
  listItems: () => Promise<ShoppingWebMcpItem[]>;
  addItem: (name: string) => Promise<ShoppingWebMcpActionResult>;
  setItemChecked: (
    id: string,
    checked: boolean,
  ) => Promise<ShoppingWebMcpActionResult>;
  setItemRecurring: (
    id: string,
    recurring: boolean,
  ) => Promise<ShoppingWebMcpActionResult>;
  renameItem: (id: string, name: string) => Promise<ShoppingWebMcpActionResult>;
  deleteItem: (id: string) => Promise<ShoppingWebMcpActionResult>;
  restoreRecurring: () => Promise<ShoppingWebMcpActionResult<string[]>>;
}

function jsonTextResult(payload: unknown, isError = false) {
  return {
    ...(isError ? { isError: true } : {}),
    content: [{ type: "text" as const, text: JSON.stringify(payload) }],
  };
}

export function isAuthorizedMcpRequest(
  request: Request,
  expectedApiKey: string | undefined,
): boolean {
  const configuredKey = expectedApiKey?.trim();
  if (!configuredKey) {
    return true;
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader) {
    return false;
  }

  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  if (!match) {
    return false;
  }

  const provided = Buffer.from(match[1], "utf8");
  const expected = Buffer.from(configuredKey, "utf8");
  if (provided.length !== expected.length) {
    return false;
  }

  return timingSafeEqual(provided, expected);
}

export function registerShoppingMcpTools(
  server: McpServer,
  service: ShoppingMcpService,
): void {
  server.registerTool(
    "list_items",
    {
      title: "List shopping items",
      description:
        "Returns items on the shopping list along with counts. Optionally filter by status (unchecked, checked, recurring) or search by name.",
      inputSchema: z.object({
        filter: z
          .enum(["all", "unchecked", "checked", "recurring"])
          .optional()
          .default("all")
          .describe(
            'Which items to return: "unchecked" (still needed), "checked" (already in cart), "recurring" (staples), or "all".',
          ),
        query: z
          .string()
          .optional()
          .describe(
            "Optional case-insensitive substring to filter items by name.",
          ),
      }),
      annotations: {
        readOnlyHint: true,
        idempotentHint: true,
      },
    },
    async ({ filter, query }) => {
      const allItems = await service.listItems();
      const trimmedQuery = query?.trim().toLowerCase();

      let filtered = allItems;
      switch (filter) {
        case "unchecked":
          filtered = filtered.filter((item) => !item.checked);
          break;
        case "checked":
          filtered = filtered.filter((item) => item.checked);
          break;
        case "recurring":
          filtered = filtered.filter((item) => item.recurring);
          break;
        case "all":
          break;
      }

      if (trimmedQuery) {
        filtered = filtered.filter((item) =>
          item.name.toLowerCase().includes(trimmedQuery),
        );
      }

      const uncheckedCount = allItems.filter((item) => !item.checked).length;
      const checkedCount = allItems.length - uncheckedCount;
      const recurringCount = allItems.filter((item) => item.recurring).length;

      return jsonTextResult({
        ok: true,
        items: filtered,
        counts: {
          total: allItems.length,
          unchecked: uncheckedCount,
          checked: checkedCount,
          recurring: recurringCount,
        },
      });
    },
  );

  server.registerTool(
    "add_item",
    {
      title: "Add shopping item",
      description:
        "Adds an item to the shopping list. If an item with the same name already exists and is checked off, it is unchecked and restored to the active list.",
      inputSchema: z.object({
        name: z
          .string()
          .trim()
          .min(1)
          .max(MAX_ITEM_NAME_LENGTH)
          .describe(
            "Name of the item to add (e.g. 'Milk', 'Sourdough bread').",
          ),
      }),
      annotations: {
        idempotentHint: true,
      },
    },
    async ({ name }) => {
      const result = await service.addItem(name);
      if (!result.ok) {
        return jsonTextResult(result, true);
      }
      return jsonTextResult({ ok: true, name });
    },
  );

  server.registerTool(
    "set_item_checked",
    {
      title: "Check or uncheck shopping item",
      description:
        "Marks a shopping list item as checked (bought / in cart) or unchecked (still needed). Identify the item by id or name.",
      inputSchema: z.object({
        id: z.string().optional().describe("The item ID from list_items."),
        name: z
          .string()
          .optional()
          .describe(
            "The item name (used if id is not provided; matched case-insensitively).",
          ),
        checked: z
          .boolean()
          .describe(
            "true to mark the item as checked/bought, false to move it back to the active list.",
          ),
      }),
      annotations: {
        idempotentHint: true,
      },
    },
    async ({ id, name, checked }) => {
      const items = await service.listItems();
      const resolved = resolveShoppingItem(items, { id, name });
      if (!resolved.ok) {
        return jsonTextResult(resolved, true);
      }

      const result = await service.setItemChecked(resolved.item.id, checked);
      if (!result.ok) {
        return jsonTextResult(result, true);
      }

      return jsonTextResult({
        ok: true,
        item: { ...resolved.item, checked },
      });
    },
  );

  server.registerTool(
    "set_item_recurring",
    {
      title: "Set item recurring status",
      description:
        "Marks or unmarks a shopping list item as a recurring staple so it can be restored in bulk for future trips.",
      inputSchema: z.object({
        id: z.string().optional().describe("The item ID from list_items."),
        name: z
          .string()
          .optional()
          .describe(
            "The item name (used if id is not provided; matched case-insensitively).",
          ),
        recurring: z
          .boolean()
          .describe("true to mark as recurring staple, false otherwise."),
      }),
      annotations: {
        idempotentHint: true,
      },
    },
    async ({ id, name, recurring }) => {
      const items = await service.listItems();
      const resolved = resolveShoppingItem(items, { id, name });
      if (!resolved.ok) {
        return jsonTextResult(resolved, true);
      }

      const result = await service.setItemRecurring(
        resolved.item.id,
        recurring,
      );
      if (!result.ok) {
        return jsonTextResult(result, true);
      }

      return jsonTextResult({
        ok: true,
        item: { ...resolved.item, recurring },
      });
    },
  );

  server.registerTool(
    "rename_item",
    {
      title: "Rename shopping item",
      description:
        "Renames an existing item on the shopping list. Identify the item by id or current name.",
      inputSchema: z.object({
        id: z.string().optional().describe("The item ID from list_items."),
        name: z
          .string()
          .optional()
          .describe(
            "The current item name (used if id is not provided; matched case-insensitively).",
          ),
        newName: z
          .string()
          .trim()
          .min(1)
          .max(MAX_ITEM_NAME_LENGTH)
          .describe("The new name for the item."),
      }),
    },
    async ({ id, name, newName }) => {
      const items = await service.listItems();
      const resolved = resolveShoppingItem(items, { id, name });
      if (!resolved.ok) {
        return jsonTextResult(resolved, true);
      }

      const result = await service.renameItem(resolved.item.id, newName);
      if (!result.ok) {
        return jsonTextResult(result, true);
      }

      return jsonTextResult({
        ok: true,
        item: { ...resolved.item, name: newName },
      });
    },
  );

  server.registerTool(
    "delete_item",
    {
      title: "Delete shopping item",
      description:
        "Permanently deletes an item from the shopping list. Identify the item by id or name.",
      inputSchema: z.object({
        id: z.string().optional().describe("The item ID from list_items."),
        name: z
          .string()
          .optional()
          .describe(
            "The item name (used if id is not provided; matched case-insensitively).",
          ),
      }),
      annotations: {
        destructiveHint: true,
      },
    },
    async ({ id, name }) => {
      const items = await service.listItems();
      const resolved = resolveShoppingItem(items, { id, name });
      if (!resolved.ok) {
        return jsonTextResult(resolved, true);
      }

      const result = await service.deleteItem(resolved.item.id);
      if (!result.ok) {
        return jsonTextResult(result, true);
      }

      return jsonTextResult({
        ok: true,
        deleted: resolved.item,
      });
    },
  );

  server.registerTool(
    "restore_recurring_items",
    {
      title: "Restore recurring items",
      description:
        "Unchecks all checked-off recurring staple items so they appear back on the active shopping list.",
      inputSchema: z.object({}),
      annotations: {
        idempotentHint: true,
      },
    },
    async () => {
      const result = await service.restoreRecurring();
      if (!result.ok) {
        return jsonTextResult(result, true);
      }

      return jsonTextResult({
        ok: true,
        restoredCount: result.data.length,
        restoredIds: result.data,
      });
    },
  );
}

export function createShoppingMcpHandler(service: ShoppingMcpService) {
  return createMcpHandler(
    (server) => {
      registerShoppingMcpTools(server, service);
    },
    {
      serverInfo: {
        name: "shopshop",
        version: "0.1.0",
      },
      instructions:
        "Manage the user's Shop Shop personal shopping list: list items, add items, check/uncheck items, toggle recurring staples, rename or delete items, and restore checked recurring items.",
    },
  );
}
