import type {
  ModelContextExecuteContext,
  ModelContextTool,
} from "../lib/webmcp.ts";

export interface ShoppingWebMcpItem {
  id: string;
  name: string;
  checked: boolean;
  recurring: boolean;
}

export type ShoppingWebMcpActionResult<T = void> =
  | (T extends void ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: string };

export interface ShoppingWebMcpBridge {
  getItems: () => readonly ShoppingWebMcpItem[];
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

type ItemResolution =
  { ok: true; item: ShoppingWebMcpItem } | { ok: false; error: string };

const MAX_ITEM_NAME_LENGTH = 256;

function assertNotAborted(context?: ModelContextExecuteContext) {
  if (context?.signal?.aborted) {
    throw new DOMException("Aborted", "AbortError");
  }
}

function readOptionalString(
  args: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = args[key];
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function resolveShoppingItem(
  items: readonly ShoppingWebMcpItem[],
  args: Record<string, unknown>,
): ItemResolution {
  const id = readOptionalString(args, "id");
  if (id !== undefined) {
    const match = items.find((item) => item.id === id);
    if (!match) {
      return { ok: false, error: `No item found with id "${id}"` };
    }
    return { ok: true, item: match };
  }

  const name = readOptionalString(args, "name");
  if (name !== undefined) {
    const exact = items.find((item) => item.name === name);
    if (exact) {
      return { ok: true, item: exact };
    }

    const lower = name.toLowerCase();
    const matches = items.filter((item) => item.name.toLowerCase() === lower);
    if (matches.length === 1) {
      return { ok: true, item: matches[0] };
    }
    if (matches.length > 1) {
      return {
        ok: false,
        error: `Multiple items match "${name}". Please specify the item "id" instead.`,
      };
    }

    return { ok: false, error: `No item found named "${name}"` };
  }

  return {
    ok: false,
    error: 'Either "id" or "name" must be provided to identify the item',
  };
}

export function createShoppingTools(
  bridge: ShoppingWebMcpBridge,
): ModelContextTool[] {
  return [
    {
      name: "list_items",
      title: "List shopping items",
      description:
        "Returns items on the shopping list along with counts. Optionally filter by status (unchecked, checked, recurring) or search by name.",
      inputSchema: {
        type: "object",
        properties: {
          filter: {
            type: "string",
            enum: ["all", "unchecked", "checked", "recurring"],
            default: "all",
            description:
              'Which items to return: "unchecked" (still needed), "checked" (already in cart), "recurring" (staples), or "all".',
          },
          query: {
            type: "string",
            description:
              "Optional case-insensitive substring to filter items by name.",
          },
        },
        additionalProperties: false,
      },
      annotations: {
        readOnlyHint: true,
      },
      execute: async (args, context) => {
        assertNotAborted(context);

        const allItems = bridge.getItems();
        const filter = readOptionalString(args, "filter") ?? "all";
        const query = readOptionalString(args, "query")?.toLowerCase();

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
          default:
            return {
              ok: false,
              error: `Invalid filter "${filter}". Expected one of: all, unchecked, checked, recurring.`,
            };
        }

        if (query !== undefined) {
          filtered = filtered.filter((item) =>
            item.name.toLowerCase().includes(query),
          );
        }

        const uncheckedCount = allItems.filter((item) => !item.checked).length;
        const checkedCount = allItems.length - uncheckedCount;
        const recurringCount = allItems.filter((item) => item.recurring).length;

        return {
          ok: true,
          items: filtered.map((item) => ({
            id: item.id,
            name: item.name,
            checked: item.checked,
            recurring: item.recurring,
          })),
          counts: {
            total: allItems.length,
            unchecked: uncheckedCount,
            checked: checkedCount,
            recurring: recurringCount,
          },
        };
      },
    },
    {
      name: "add_item",
      title: "Add shopping item",
      description:
        "Adds an item to the shopping list. If an item with the same name already exists and is checked off, it is unchecked and restored to the active list.",
      inputSchema: {
        type: "object",
        properties: {
          name: {
            type: "string",
            minLength: 1,
            maxLength: MAX_ITEM_NAME_LENGTH,
            description:
              "Name of the item to add (e.g. 'Milk', 'Sourdough bread').",
          },
        },
        required: ["name"],
        additionalProperties: false,
      },
      execute: async (args, context) => {
        assertNotAborted(context);

        const name = readOptionalString(args, "name");
        if (name === undefined) {
          return { ok: false, error: "Item name cannot be empty" };
        }

        const result = await bridge.addItem(name);
        if (!result.ok) {
          return result;
        }

        return { ok: true, name };
      },
    },
    {
      name: "set_item_checked",
      title: "Check or uncheck shopping item",
      description:
        "Marks a shopping list item as checked (bought / in cart) or unchecked (still needed). Identify the item by id or name.",
      inputSchema: {
        type: "object",
        properties: {
          id: {
            type: "string",
            description: "The item ID from list_items.",
          },
          name: {
            type: "string",
            description:
              "The item name (used if id is not provided; matched case-insensitively).",
          },
          checked: {
            type: "boolean",
            description:
              "true to mark the item as checked/bought, false to move it back to the active list.",
          },
        },
        required: ["checked"],
        additionalProperties: false,
      },
      execute: async (args, context) => {
        assertNotAborted(context);

        if (typeof args.checked !== "boolean") {
          return { ok: false, error: '"checked" must be a boolean' };
        }

        const resolved = resolveShoppingItem(bridge.getItems(), args);
        if (!resolved.ok) {
          return resolved;
        }

        const result = await bridge.setItemChecked(
          resolved.item.id,
          args.checked,
        );
        if (!result.ok) {
          return result;
        }

        return {
          ok: true,
          item: { ...resolved.item, checked: args.checked },
        };
      },
    },
    {
      name: "set_item_recurring",
      title: "Set item recurring status",
      description:
        "Marks or unmarks a shopping list item as a recurring staple so it can be restored in bulk for future trips.",
      inputSchema: {
        type: "object",
        properties: {
          id: {
            type: "string",
            description: "The item ID from list_items.",
          },
          name: {
            type: "string",
            description:
              "The item name (used if id is not provided; matched case-insensitively).",
          },
          recurring: {
            type: "boolean",
            description: "true to mark as recurring staple, false otherwise.",
          },
        },
        required: ["recurring"],
        additionalProperties: false,
      },
      execute: async (args, context) => {
        assertNotAborted(context);

        if (typeof args.recurring !== "boolean") {
          return { ok: false, error: '"recurring" must be a boolean' };
        }

        const resolved = resolveShoppingItem(bridge.getItems(), args);
        if (!resolved.ok) {
          return resolved;
        }

        const result = await bridge.setItemRecurring(
          resolved.item.id,
          args.recurring,
        );
        if (!result.ok) {
          return result;
        }

        return {
          ok: true,
          item: { ...resolved.item, recurring: args.recurring },
        };
      },
    },
    {
      name: "rename_item",
      title: "Rename shopping item",
      description:
        "Renames an existing item on the shopping list. Identify the item by id or current name.",
      inputSchema: {
        type: "object",
        properties: {
          id: {
            type: "string",
            description: "The item ID from list_items.",
          },
          name: {
            type: "string",
            description:
              "The current item name (used if id is not provided; matched case-insensitively).",
          },
          newName: {
            type: "string",
            minLength: 1,
            maxLength: MAX_ITEM_NAME_LENGTH,
            description: "The new name for the item.",
          },
        },
        required: ["newName"],
        additionalProperties: false,
      },
      execute: async (args, context) => {
        assertNotAborted(context);

        const newName = readOptionalString(args, "newName");
        if (newName === undefined) {
          return { ok: false, error: "New item name cannot be empty" };
        }

        const resolved = resolveShoppingItem(bridge.getItems(), args);
        if (!resolved.ok) {
          return resolved;
        }

        const result = await bridge.renameItem(resolved.item.id, newName);
        if (!result.ok) {
          return result;
        }

        return {
          ok: true,
          item: { ...resolved.item, name: newName },
        };
      },
    },
    {
      name: "delete_item",
      title: "Delete shopping item",
      description:
        "Permanently deletes an item from the shopping list. Identify the item by id or name.",
      inputSchema: {
        type: "object",
        properties: {
          id: {
            type: "string",
            description: "The item ID from list_items.",
          },
          name: {
            type: "string",
            description:
              "The item name (used if id is not provided; matched case-insensitively).",
          },
        },
        additionalProperties: false,
      },
      annotations: {
        consequentialHint: true,
      },
      execute: async (args, context) => {
        assertNotAborted(context);

        const resolved = resolveShoppingItem(bridge.getItems(), args);
        if (!resolved.ok) {
          return resolved;
        }

        const result = await bridge.deleteItem(resolved.item.id);
        if (!result.ok) {
          return result;
        }

        return {
          ok: true,
          deleted: resolved.item,
        };
      },
    },
    {
      name: "restore_recurring_items",
      title: "Restore recurring items",
      description:
        "Unchecks all checked-off recurring staple items so they appear back on the active shopping list.",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: async (_args, context) => {
        assertNotAborted(context);

        const result = await bridge.restoreRecurring();
        if (!result.ok) {
          return result;
        }

        return {
          ok: true,
          restoredCount: result.data.length,
          restoredIds: result.data,
        };
      },
    },
  ];
}
