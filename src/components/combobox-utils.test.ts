import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { filterComboboxOptions } from "./combobox-utils.ts";

const items = [
  { id: "1", name: "Almond milk" },
  { id: "2", name: "Buttermilk" },
  { id: "3", name: "Milk" },
  { id: "4", name: "Milk chocolate" },
  { id: "5", name: "Oat milk" },
];

void describe("filterComboboxOptions", async () => {
  await it("puts exact match first, followed by prefix then substring matches", () => {
    const { filtered, hasExactMatch } = filterComboboxOptions(items, "milk");
    assert.equal(hasExactMatch, true);
    assert.deepEqual(
      filtered.map((item) => item.name),
      ["Milk", "Milk chocolate", "Almond milk", "Buttermilk", "Oat milk"],
    );
  });

  await it("handles trimmed case-insensitive queries", () => {
    const { filtered, hasExactMatch } = filterComboboxOptions(
      items,
      "  MILK  ",
    );
    assert.equal(hasExactMatch, true);
    assert.equal(filtered[0].name, "Milk");
  });

  await it("returns hasExactMatch=false when no exact match exists", () => {
    const { filtered, hasExactMatch } = filterComboboxOptions(items, "mil");
    assert.equal(hasExactMatch, false);
    assert.deepEqual(
      filtered.map((item) => item.name),
      ["Milk", "Milk chocolate", "Almond milk", "Buttermilk", "Oat milk"],
    );
  });

  await it("returns all options unchanged when query is empty", () => {
    const { filtered, hasExactMatch } = filterComboboxOptions(items, "   ");
    assert.equal(hasExactMatch, false);
    assert.deepEqual(filtered, items);
  });
});
