import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  applyOptimisticAction,
  type OptimisticItem,
} from "./optimistic-items.ts";

const baseItems: OptimisticItem[] = [
  { id: "1", name: "Apples", checked: false, recurring: true },
  { id: "2", name: "Bread", checked: true, recurring: true },
  { id: "3", name: "Cookies", checked: true, recurring: false },
];

void describe("applyOptimisticAction", async () => {
  await it("inserts a new item in sorted order", () => {
    const result = applyOptimisticAction(baseItems, {
      type: "add",
      id: "4",
      name: "Bananas",
    });
    assert.deepEqual(
      result.map((i) => i.name),
      ["Apples", "Bananas", "Bread", "Cookies"],
    );
    assert.equal(result[1].checked, false);
    assert.equal(result[1].recurring, false);
  });

  await it("unchecks an existing checked item without duplicating or losing recurring", () => {
    const result = applyOptimisticAction(baseItems, {
      type: "add",
      id: "temp-id",
      name: "Bread",
    });
    assert.equal(result.length, 3);
    const bread = result.find((i) => i.id === "2");
    assert.deepEqual(bread, {
      id: "2",
      name: "Bread",
      checked: false,
      recurring: true,
    });
  });

  await it("renames both unchecked and checked items cleanly", () => {
    const result = applyOptimisticAction(baseItems, {
      type: "rename",
      id: "1",
      name: "Zucchini",
    });
    assert.deepEqual(
      result.map((i) => i.name),
      ["Bread", "Cookies", "Zucchini"],
    );
  });

  await it("restores only checked recurring items and undoes only the restored IDs", () => {
    const restored = applyOptimisticAction(baseItems, {
      type: "restoreRecurring",
    });
    assert.equal(restored.find((i) => i.id === "1")?.checked, false);
    assert.equal(restored.find((i) => i.id === "2")?.checked, false);
    assert.equal(restored.find((i) => i.id === "3")?.checked, true);

    const undone = applyOptimisticAction(restored, {
      type: "undoRestoreRecurring",
      ids: ["2"],
    });
    // Item 1 was already unchecked before restore, so it MUST stay unchecked
    assert.equal(undone.find((i) => i.id === "1")?.checked, false);
    assert.equal(undone.find((i) => i.id === "2")?.checked, true);
    assert.equal(undone.find((i) => i.id === "3")?.checked, true);
  });

  await it("toggles checked, recurring, and deletes items", () => {
    const toggled = applyOptimisticAction(baseItems, {
      type: "toggleChecked",
      id: "1",
      checked: true,
    });
    assert.equal(toggled.find((i) => i.id === "1")?.checked, true);

    const recurring = applyOptimisticAction(toggled, {
      type: "toggleRecurring",
      id: "3",
      recurring: true,
    });
    assert.equal(recurring.find((i) => i.id === "3")?.recurring, true);

    const deleted = applyOptimisticAction(recurring, {
      type: "delete",
      id: "2",
    });
    assert.equal(deleted.length, 2);
    assert.equal(
      deleted.some((i) => i.id === "2"),
      false,
    );
  });
});
