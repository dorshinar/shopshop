"use client";

import { Item } from "@/db/schema";
import { ListItem } from "./list-item";
import { startTransition, use, useOptimistic } from "react";
import { AddItem } from "./add-item";
import {
  checkItem,
  deleteItem,
  insertItem,
  restoreRecurring,
  undoRestoreRecurring,
  updateName,
  updateRecurring,
} from "@/api/actions";
import { Button } from "./button";
import Separator from "./separator";
import { toast } from "sonner";
import { createId } from "@paralleldrive/cuid2";
import {
  applyOptimisticAction,
  type OptimisticAction,
} from "./optimistic-items";

interface Props {
  itemsPromise: Promise<Item[]>;
}

export function ListsWrapper({ itemsPromise }: Props) {
  const items = use(itemsPromise);
  const [optimisticItems, dispatchOptimistic] = useOptimistic<
    Item[],
    OptimisticAction
  >(items, applyOptimisticAction);

  const unchecked = optimisticItems.filter((item) => !item.checked);
  const checked = optimisticItems.filter((item) => item.checked);

  function handleAddItem(name: string) {
    startTransition(async () => {
      dispatchOptimistic({ type: "add", id: createId(), name });
      const result = await insertItem(name);
      if (!result.ok) {
        toast.error(result.error);
      }
    });
  }

  function handleToggleChecked(id: string, nextChecked: boolean) {
    startTransition(async () => {
      dispatchOptimistic({ type: "toggleChecked", id, checked: nextChecked });
      const result = await checkItem(id, nextChecked);
      if (!result.ok) {
        toast.error(result.error);
      }
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      dispatchOptimistic({ type: "delete", id });
      const result = await deleteItem(id);
      if (!result.ok) {
        toast.error(result.error);
      }
    });
  }

  function handleToggleRecurring(id: string, nextRecurring: boolean) {
    startTransition(async () => {
      dispatchOptimistic({
        type: "toggleRecurring",
        id,
        recurring: nextRecurring,
      });
      const result = await updateRecurring(id, nextRecurring);
      if (!result.ok) {
        toast.error(result.error);
      }
    });
  }

  function handleRename(id: string, name: string): Promise<boolean> {
    return new Promise((resolve) => {
      startTransition(async () => {
        dispatchOptimistic({ type: "rename", id, name });
        const result = await updateName(id, name);
        if (!result.ok) {
          toast.error(result.error);
          resolve(false);
          return;
        }
        resolve(true);
      });
    });
  }

  function handleRestoreRecurring() {
    const hasRecurringChecked = checked.some((item) => item.recurring);
    if (!hasRecurringChecked) {
      toast.info("No recurring items to restore");
      return;
    }

    startTransition(async () => {
      dispatchOptimistic({ type: "restoreRecurring" });
      const result = await restoreRecurring();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      const restoredItemIds = result.data;
      if (restoredItemIds.length === 0) {
        return;
      }

      toast.success("Recurring items restored", {
        action: {
          label: "Undo",
          onClick: () => {
            startTransition(async () => {
              dispatchOptimistic({
                type: "undoRestoreRecurring",
                ids: restoredItemIds,
              });
              const undoResult = await undoRestoreRecurring(restoredItemIds);
              if (!undoResult.ok) {
                toast.error(undoResult.error);
              }
            });
          },
        },
      });
    });
  }

  return (
    <>
      <ul className="mt-1 w-full">
        {unchecked.map((item) => (
          <ListItem
            key={item.id}
            item={item}
            onToggleChecked={handleToggleChecked}
            onDelete={handleDelete}
            onToggleRecurring={handleToggleRecurring}
            onRename={handleRename}
          />
        ))}
      </ul>

      <AddItem items={optimisticItems} onItemAdded={handleAddItem} />
      <div className="flex gap-2 items-center justify-center my-4">
        <Button type="button" onClick={handleRestoreRecurring}>
          Restore recurring
        </Button>
      </div>
      <Separator />
      <h2 className="mt-3 w-full text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide">
        Checked items
      </h2>

      <ul className="mt-1 w-full">
        {checked.map((item) => (
          <ListItem
            key={item.id}
            item={item}
            onToggleChecked={handleToggleChecked}
            onDelete={handleDelete}
            onToggleRecurring={handleToggleRecurring}
            onRename={handleRename}
          />
        ))}
      </ul>
    </>
  );
}
