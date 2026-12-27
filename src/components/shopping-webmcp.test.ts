import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  registerWebMcpTools,
  type ModelContext,
  type ModelContextTool,
} from "../lib/webmcp.ts";
import {
  createShoppingTools,
  type ShoppingWebMcpBridge,
  type ShoppingWebMcpItem,
} from "./shopping-webmcp.ts";

function createTestBridge(initialItems: ShoppingWebMcpItem[]) {
  const items = initialItems.map((item) => ({ ...item }));
  const calls: Array<{ action: string; args: unknown[] }> = [];

  const bridge: ShoppingWebMcpBridge = {
    getItems: () => items,
    addItem: async (name) => {
      calls.push({ action: "addItem", args: [name] });
      return { ok: true };
    },
    setItemChecked: async (id, checked) => {
      calls.push({ action: "setItemChecked", args: [id, checked] });
      return { ok: true };
    },
    setItemRecurring: async (id, recurring) => {
      calls.push({ action: "setItemRecurring", args: [id, recurring] });
      return { ok: true };
    },
    renameItem: async (id, name) => {
      calls.push({ action: "renameItem", args: [id, name] });
      return { ok: true };
    },
    deleteItem: async (id) => {
      calls.push({ action: "deleteItem", args: [id] });
      return { ok: true };
    },
    restoreRecurring: async () => {
      calls.push({ action: "restoreRecurring", args: [] });
      return { ok: true, data: ["2"] };
    },
  };

  return { bridge, calls };
}

function getTool(tools: readonly ModelContextTool[], name: string) {
  const tool = tools.find((entry) => entry.name === name);
  assert.ok(tool, `Expected tool "${name}" to be defined`);
  return tool;
}

const sampleItems: ShoppingWebMcpItem[] = [
  { id: "1", name: "Apples", checked: false, recurring: true },
  { id: "2", name: "Bread", checked: true, recurring: true },
  { id: "3", name: "Cookies", checked: true, recurring: false },
];

void describe("registerWebMcpTools", async () => {
  await it("registers all tools with a shared AbortSignal and cleans up on dispose", () => {
    const registered: Array<{ name: string; signal?: AbortSignal }> = [];
    const unregistered: string[] = [];

    const mockContext: ModelContext = {
      registerTool(tool, options) {
        registered.push({ name: tool.name, signal: options?.signal });
      },
      unregisterTool(name) {
        unregistered.push(name);
      },
    };

    const { bridge } = createTestBridge(sampleItems);
    const tools = createShoppingTools(bridge);
    const dispose = registerWebMcpTools(mockContext, tools);

    assert.equal(registered.length, tools.length);
    for (const entry of registered) {
      assert.equal(entry.signal?.aborted, false);
    }

    dispose();

    for (const entry of registered) {
      assert.equal(entry.signal?.aborted, true);
    }
    assert.deepEqual(
      unregistered,
      tools.map((tool) => tool.name),
    );
  });
});

void describe("createShoppingTools", async () => {
  await it("lists and filters items with accurate counts and readOnlyHint", async () => {
    const { bridge } = createTestBridge(sampleItems);
    const listTool = getTool(createShoppingTools(bridge), "list_items");

    assert.equal(listTool.annotations?.readOnlyHint, true);

    const all = (await listTool.execute({})) as {
      ok: boolean;
      items: ShoppingWebMcpItem[];
      counts: {
        total: number;
        unchecked: number;
        checked: number;
        recurring: number;
      };
    };
    assert.equal(all.ok, true);
    assert.equal(all.items.length, 3);
    assert.deepEqual(all.counts, {
      total: 3,
      unchecked: 1,
      checked: 2,
      recurring: 2,
    });

    const unchecked = (await listTool.execute({ filter: "unchecked" })) as {
      items: ShoppingWebMcpItem[];
    };
    assert.deepEqual(
      unchecked.items.map((item) => item.name),
      ["Apples"],
    );

    const queried = (await listTool.execute({
      filter: "checked",
      query: "cook",
    })) as { items: ShoppingWebMcpItem[] };
    assert.deepEqual(
      queried.items.map((item) => item.name),
      ["Cookies"],
    );
  });

  await it("adds an item and validates non-empty name", async () => {
    const { bridge, calls } = createTestBridge(sampleItems);
    const addTool = getTool(createShoppingTools(bridge), "add_item");

    const bad = await addTool.execute({ name: "   " });
    assert.deepEqual(bad, { ok: false, error: "Item name cannot be empty" });

    const good = await addTool.execute({ name: "  Milk  " });
    assert.deepEqual(good, { ok: true, name: "Milk" });
    assert.deepEqual(calls, [{ action: "addItem", args: ["Milk"] }]);
  });

  await it("checks, marks recurring, renames, and deletes items by id or case-insensitive name", async () => {
    const { bridge, calls } = createTestBridge(sampleItems);
    const tools = createShoppingTools(bridge);

    const checkResult = await getTool(tools, "set_item_checked").execute({
      name: "apples",
      checked: true,
    });
    assert.deepEqual(checkResult, {
      ok: true,
      item: { id: "1", name: "Apples", checked: true, recurring: true },
    });

    const recurringResult = await getTool(tools, "set_item_recurring").execute({
      id: "3",
      recurring: true,
    });
    assert.deepEqual(recurringResult, {
      ok: true,
      item: { id: "3", name: "Cookies", checked: true, recurring: true },
    });

    const renameResult = await getTool(tools, "rename_item").execute({
      name: "Bread",
      newName: "Sourdough",
    });
    assert.deepEqual(renameResult, {
      ok: true,
      item: { id: "2", name: "Sourdough", checked: true, recurring: true },
    });

    const deleteTool = getTool(tools, "delete_item");
    assert.equal(deleteTool.annotations?.consequentialHint, true);
    const deleteResult = await deleteTool.execute({ id: "3" });
    assert.deepEqual(deleteResult, {
      ok: true,
      deleted: sampleItems[2],
    });

    assert.deepEqual(calls, [
      { action: "setItemChecked", args: ["1", true] },
      { action: "setItemRecurring", args: ["3", true] },
      { action: "renameItem", args: ["2", "Sourdough"] },
      { action: "deleteItem", args: ["3"] },
    ]);
  });

  await it("returns a helpful error when an item cannot be found", async () => {
    const { bridge } = createTestBridge(sampleItems);
    const tools = createShoppingTools(bridge);

    const result = await getTool(tools, "delete_item").execute({
      name: "Dragonfruit",
    });
    assert.deepEqual(result, {
      ok: false,
      error: 'No item found named "Dragonfruit"',
    });
  });

  await it("restores recurring items and returns restored count and IDs", async () => {
    const { bridge, calls } = createTestBridge(sampleItems);
    const restoreTool = getTool(
      createShoppingTools(bridge),
      "restore_recurring_items",
    );

    const result = await restoreTool.execute({});
    assert.deepEqual(result, {
      ok: true,
      restoredCount: 1,
      restoredIds: ["2"],
    });
    assert.deepEqual(calls, [{ action: "restoreRecurring", args: [] }]);
  });

  await it("aborts execution immediately if signal is already aborted", async () => {
    const { bridge } = createTestBridge(sampleItems);
    const listTool = getTool(createShoppingTools(bridge), "list_items");
    const controller = new AbortController();
    controller.abort();

    await assert.rejects(
      () => listTool.execute({}, { signal: controller.signal }),
      { name: "AbortError" },
    );
  });
});
