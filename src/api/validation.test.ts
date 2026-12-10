import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  isUniqueConstraintError,
  MAX_ITEM_NAME_LENGTH,
  parseItemId,
  parseItemIds,
  parseItemName,
} from "./validation.ts";

void describe("parseItemName", async () => {
  await it("trims valid item names", () => {
    assert.deepEqual(parseItemName("  Milk  "), { ok: true, value: "Milk" });
  });

  await it("rejects empty and whitespace-only names", () => {
    assert.equal(parseItemName("").ok, false);
    assert.equal(parseItemName("   \t\n ").ok, false);
    assert.equal(parseItemName(null).ok, false);
  });

  await it("enforces max length", () => {
    const exact = "a".repeat(MAX_ITEM_NAME_LENGTH);
    assert.deepEqual(parseItemName(exact), { ok: true, value: exact });
    assert.equal(parseItemName("a".repeat(MAX_ITEM_NAME_LENGTH + 1)).ok, false);
  });
});

void describe("parseItemId & parseItemIds", async () => {
  await it("validates single item id", () => {
    assert.deepEqual(parseItemId("abc123"), { ok: true, value: "abc123" });
    assert.equal(parseItemId("").ok, false);
    assert.equal(parseItemId("   ").ok, false);
    assert.equal(parseItemId(123).ok, false);
  });

  await it("validates arrays of item ids", () => {
    assert.deepEqual(parseItemIds(["a", "b"]), { ok: true, value: ["a", "b"] });
    assert.deepEqual(parseItemIds([]), { ok: true, value: [] });
    assert.equal(parseItemIds("not-an-array").ok, false);
    assert.equal(parseItemIds(["a", ""]).ok, false);
    assert.equal(parseItemIds(["a", 42]).ok, false);
  });
});

void describe("isUniqueConstraintError", async () => {
  await it("detects Postgres 23505 directly and via error.cause", () => {
    assert.equal(isUniqueConstraintError({ code: "23505" }), true);
    assert.equal(
      isUniqueConstraintError(new Error("fail", { cause: { code: "23505" } })),
      true,
    );
    assert.equal(isUniqueConstraintError({ code: "22001" }), false);
    assert.equal(isUniqueConstraintError(null), false);
  });
});
