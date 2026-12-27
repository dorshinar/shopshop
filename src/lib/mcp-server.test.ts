import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createShoppingMcpHandler,
  isAuthorizedMcpRequest,
  type ShoppingMcpService,
} from "./mcp-server.ts";
import type { ShoppingWebMcpItem } from "../components/shopping-webmcp.ts";

function createInMemoryService(initialItems: ShoppingWebMcpItem[]) {
  let items = initialItems.map((item) => ({ ...item }));

  const service: ShoppingMcpService = {
    async listItems() {
      return items.map((item) => ({ ...item }));
    },
    async addItem(name) {
      const existing = items.find((item) => item.name === name);
      if (existing) {
        existing.checked = false;
      } else {
        items.push({
          id: String(items.length + 1),
          name,
          checked: false,
          recurring: false,
        });
      }
      return { ok: true };
    },
    async setItemChecked(id, checked) {
      const target = items.find((item) => item.id === id);
      if (target) {
        target.checked = checked;
      }
      return { ok: true };
    },
    async setItemRecurring(id, recurring) {
      const target = items.find((item) => item.id === id);
      if (target) {
        target.recurring = recurring;
      }
      return { ok: true };
    },
    async renameItem(id, name) {
      if (items.some((item) => item.name === name && item.id !== id)) {
        return { ok: false, error: `"${name}" already exists` };
      }
      const target = items.find((item) => item.id === id);
      if (target) {
        target.name = name;
      }
      return { ok: true };
    },
    async deleteItem(id) {
      items = items.filter((item) => item.id !== id);
      return { ok: true };
    },
    async restoreRecurring() {
      const restored: string[] = [];
      for (const item of items) {
        if (item.recurring && item.checked) {
          item.checked = false;
          restored.push(item.id);
        }
      }
      return { ok: true, data: restored };
    },
  };

  return service;
}

async function postMcpRpc(
  handler: (request: Request) => Promise<Response>,
  body: Record<string, unknown>,
) {
  const response = await handler(
    new Request("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify(body),
    }),
  );

  assert.equal(response.status, 200);
  const contentType = response.headers.get("content-type") ?? "";
  const raw = await response.text();

  if (contentType.includes("text/event-stream")) {
    const dataLine = raw.split("\n").find((line) => line.startsWith("data: "));
    assert.ok(dataLine, `Expected SSE data line, got: ${raw}`);
    return JSON.parse(dataLine.slice("data: ".length)) as Record<
      string,
      unknown
    >;
  }

  return JSON.parse(raw) as Record<string, unknown>;
}

void describe("isAuthorizedMcpRequest", async () => {
  await it("allows all requests when MCP_API_KEY is unset or blank", () => {
    const req = new Request("http://localhost/api/mcp", { method: "POST" });
    assert.equal(isAuthorizedMcpRequest(req, undefined), true);
    assert.equal(isAuthorizedMcpRequest(req, "   "), true);
  });

  await it("enforces exact Bearer token match when MCP_API_KEY is configured", () => {
    const valid = new Request("http://localhost/api/mcp", {
      method: "POST",
      headers: { authorization: "Bearer secret-token-123" },
    });
    const wrong = new Request("http://localhost/api/mcp", {
      method: "POST",
      headers: { authorization: "Bearer wrong-token" },
    });
    const missing = new Request("http://localhost/api/mcp", { method: "POST" });

    assert.equal(isAuthorizedMcpRequest(valid, "secret-token-123"), true);
    assert.equal(isAuthorizedMcpRequest(wrong, "secret-token-123"), false);
    assert.equal(isAuthorizedMcpRequest(missing, "secret-token-123"), false);
  });
});

void describe("createShoppingMcpHandler", async () => {
  await it("lists all 7 shopping tools via tools/list", async () => {
    const handler = createShoppingMcpHandler(
      createInMemoryService([
        { id: "1", name: "Apples", checked: false, recurring: true },
      ]),
    );

    const listResponse = await postMcpRpc(handler, {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
      params: {},
    });

    const result = listResponse.result as {
      tools: Array<{ name: string }>;
    };
    assert.deepEqual(
      result.tools.map((tool) => tool.name),
      [
        "list_items",
        "add_item",
        "set_item_checked",
        "set_item_recurring",
        "rename_item",
        "delete_item",
        "restore_recurring_items",
      ],
    );
  });

  await it("executes shopping list tools end-to-end over Streamable HTTP", async () => {
    const handler = createShoppingMcpHandler(
      createInMemoryService([
        { id: "1", name: "Apples", checked: false, recurring: true },
        { id: "2", name: "Bread", checked: true, recurring: true },
      ]),
    );

    const addRpc = await postMcpRpc(handler, {
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: "add_item", arguments: { name: "Milk" } },
    });
    const addResult = addRpc.result as {
      isError?: boolean;
      content: Array<{ text: string }>;
    };
    assert.notEqual(addResult.isError, true);
    assert.deepEqual(JSON.parse(addResult.content[0].text), {
      ok: true,
      name: "Milk",
    });

    const checkRpc = await postMcpRpc(handler, {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "set_item_checked",
        arguments: { name: "milk", checked: true },
      },
    });
    const checkResult = checkRpc.result as {
      content: Array<{ text: string }>;
    };
    assert.equal(JSON.parse(checkResult.content[0].text).item.checked, true);

    const restoreRpc = await postMcpRpc(handler, {
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: { name: "restore_recurring_items", arguments: {} },
    });
    const restoreResult = restoreRpc.result as {
      content: Array<{ text: string }>;
    };
    assert.deepEqual(JSON.parse(restoreResult.content[0].text), {
      ok: true,
      restoredCount: 1,
      restoredIds: ["2"],
    });

    const missingRpc = await postMcpRpc(handler, {
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: { name: "delete_item", arguments: { name: "Dragonfruit" } },
    });
    const missingResult = missingRpc.result as {
      isError?: boolean;
      content: Array<{ text: string }>;
    };
    assert.equal(missingResult.isError, true);
    assert.deepEqual(JSON.parse(missingResult.content[0].text), {
      ok: false,
      error: 'No item found named "Dragonfruit"',
    });
  });
});
