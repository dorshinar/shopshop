export interface OptimisticItem {
  id: string;
  name: string;
  checked: boolean;
  recurring: boolean;
}

export type OptimisticAction =
  | { type: "add"; id: string; name: string }
  | { type: "delete"; id: string }
  | { type: "toggleChecked"; id: string; checked: boolean }
  | { type: "toggleRecurring"; id: string; recurring: boolean }
  | { type: "rename"; id: string; name: string }
  | { type: "restoreRecurring" }
  | { type: "undoRestoreRecurring"; ids: string[] };

export function applyOptimisticAction<T extends OptimisticItem>(
  items: T[],
  action: OptimisticAction,
): T[] {
  switch (action.type) {
    case "add": {
      const existing = items.find((item) => item.name === action.name);
      if (existing) {
        return items.map((item) =>
          item.id === existing.id ? { ...item, checked: false } : item,
        );
      }

      const next = [
        ...items,
        {
          id: action.id,
          name: action.name,
          checked: false,
          recurring: false,
        } as T,
      ];
      return next.toSorted((a, b) => a.name.localeCompare(b.name));
    }

    case "delete":
      return items.filter((item) => item.id !== action.id);

    case "toggleChecked":
      return items.map((item) =>
        item.id === action.id ? { ...item, checked: action.checked } : item,
      );

    case "toggleRecurring":
      return items.map((item) =>
        item.id === action.id ? { ...item, recurring: action.recurring } : item,
      );

    case "rename":
      return items
        .map((item) =>
          item.id === action.id ? { ...item, name: action.name } : item,
        )
        .toSorted((a, b) => a.name.localeCompare(b.name));

    case "restoreRecurring":
      return items.map((item) =>
        item.recurring && item.checked ? { ...item, checked: false } : item,
      );

    case "undoRestoreRecurring": {
      const idSet = new Set(action.ids);
      return items.map((item) =>
        idSet.has(item.id) ? { ...item, checked: true } : item,
      );
    }
  }
}
