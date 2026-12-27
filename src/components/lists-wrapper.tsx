"use client";

import {
  startTransition,
  useEffect,
  useOptimistic,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronDown,
  RotateCcw,
  ShoppingBasket,
} from "lucide-react";
import { toast } from "sonner";
import { Item } from "@/db/schema";
import {
  type ActionResult,
  checkItem,
  deleteItem,
  insertItem,
  restoreRecurring,
  undoRestoreRecurring,
  updateName,
  updateRecurring,
} from "@/api/actions";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";
import { AddItem } from "./add-item";
import { createOptimisticId, writeCachedItems } from "./items-cache";
import { ListItem } from "./list-item";
import {
  applyOptimisticAction,
  type OptimisticAction,
} from "./optimistic-items";
import { useShoppingWebMcp } from "./use-shopping-webmcp";

const RESUME_REFRESH_THRESHOLD_MS = 15_000;

interface Props {
  items: Item[];
}

export function ListsWrapper({ items }: Props) {
  const router = useRouter();
  const [checkedOpen, setCheckedOpen] = useState(true);
  const [optimisticItems, dispatchOptimistic] = useOptimistic<
    Item[],
    OptimisticAction
  >(items, applyOptimisticAction);
  const inFlightMutationsRef = useRef(0);
  const hiddenAtRef = useRef<number | null>(null);

  useEffect(() => {
    writeCachedItems(optimisticItems);
  }, [optimisticItems]);

  useEffect(() => {
    function handleVisibilityChange() {
      if (document.visibilityState === "hidden") {
        hiddenAtRef.current = Date.now();
        return;
      }

      if (
        hiddenAtRef.current !== null &&
        Date.now() - hiddenAtRef.current >= RESUME_REFRESH_THRESHOLD_MS &&
        inFlightMutationsRef.current === 0
      ) {
        startTransition(() => {
          router.refresh();
        });
      }
      hiddenAtRef.current = null;
    }

    function handleOnline() {
      if (inFlightMutationsRef.current === 0) {
        startTransition(() => {
          router.refresh();
        });
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("online", handleOnline);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("online", handleOnline);
    };
  }, [router]);

  const unchecked = optimisticItems.filter((item) => !item.checked);
  const checked = optimisticItems.filter((item) => item.checked);
  const recurringCheckedCount = checked.filter((item) => item.recurring).length;
  const allDone = optimisticItems.length > 0 && unchecked.length === 0;

  function runMutation<T>(work: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      startTransition(async () => {
        inFlightMutationsRef.current += 1;
        try {
          resolve(await work());
        } catch (error) {
          reject(error);
        } finally {
          inFlightMutationsRef.current -= 1;
        }
      });
    });
  }

  function performAddItem(name: string): Promise<ActionResult> {
    return runMutation(async () => {
      dispatchOptimistic({ type: "add", id: createOptimisticId(), name });
      const result = await insertItem(name);
      if (!result.ok) {
        toast.error(result.error);
      }
      return result;
    });
  }

  function handleAddItem(name: string) {
    void performAddItem(name);
  }

  function performToggleChecked(
    id: string,
    nextChecked: boolean,
  ): Promise<ActionResult> {
    return runMutation(async () => {
      dispatchOptimistic({ type: "toggleChecked", id, checked: nextChecked });
      const result = await checkItem(id, nextChecked);
      if (!result.ok) {
        toast.error(result.error);
      }
      return result;
    });
  }

  function handleToggleChecked(id: string, nextChecked: boolean) {
    void performToggleChecked(id, nextChecked);
  }

  function performDelete(id: string): Promise<ActionResult> {
    return runMutation(async () => {
      dispatchOptimistic({ type: "delete", id });
      const result = await deleteItem(id);
      if (!result.ok) {
        toast.error(result.error);
      }
      return result;
    });
  }

  function handleDelete(id: string) {
    void performDelete(id);
  }

  function performToggleRecurring(
    id: string,
    nextRecurring: boolean,
  ): Promise<ActionResult> {
    return runMutation(async () => {
      dispatchOptimistic({
        type: "toggleRecurring",
        id,
        recurring: nextRecurring,
      });
      const result = await updateRecurring(id, nextRecurring);
      if (!result.ok) {
        toast.error(result.error);
      }
      return result;
    });
  }

  function handleToggleRecurring(id: string, nextRecurring: boolean) {
    void performToggleRecurring(id, nextRecurring);
  }

  function performRename(id: string, name: string): Promise<ActionResult> {
    return runMutation(async () => {
      dispatchOptimistic({ type: "rename", id, name });
      const result = await updateName(id, name);
      if (!result.ok) {
        toast.error(result.error);
      }
      return result;
    });
  }

  async function handleRename(id: string, name: string): Promise<boolean> {
    const result = await performRename(id, name);
    return result.ok;
  }

  function performRestoreRecurring(): Promise<ActionResult<string[]>> {
    if (recurringCheckedCount === 0) {
      toast.info("No recurring items to restore");
      return Promise.resolve({ ok: true, data: [] });
    }

    return runMutation(async () => {
      dispatchOptimistic({ type: "restoreRecurring" });
      const result = await restoreRecurring();
      if (!result.ok) {
        toast.error(result.error);
        return result;
      }

      const restoredItemIds = result.data;
      if (restoredItemIds.length === 0) {
        return result;
      }

      toast.success(
        `Restored ${restoredItemIds.length} recurring ${
          restoredItemIds.length === 1 ? "item" : "items"
        }`,
        {
          action: {
            label: "Undo",
            onClick: () => {
              void runMutation(async () => {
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
        },
      );

      return result;
    });
  }

  function handleRestoreRecurring() {
    void performRestoreRecurring();
  }

  useShoppingWebMcp({
    getItems: () => optimisticItems,
    addItem: performAddItem,
    setItemChecked: performToggleChecked,
    setItemRecurring: performToggleRecurring,
    renameItem: performRename,
    deleteItem: performDelete,
    restoreRecurring: performRestoreRecurring,
  });

  return (
    <Card className="w-full max-w-xl shadow-md shadow-black/[0.03] dark:shadow-black/25">
      <CardHeader className="p-3.5 pb-3 sm:p-6 sm:pb-4">
        <AddItem items={optimisticItems} onItemAdded={handleAddItem} />
      </CardHeader>

      <CardContent className="flex flex-col gap-4 px-3.5 pb-4 sm:gap-5 sm:px-6 sm:pb-6">
        {unchecked.length > 0 ? (
          <ul className="flex w-full flex-col divide-y divide-border/55 sm:divide-y-0 sm:gap-0.5">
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
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/25 px-5 py-7 text-center">
            {allDone ? (
              <>
                <div className="flex size-10 items-center justify-center rounded-full bg-primary/12 text-primary">
                  <CheckCircle2 className="size-5" />
                </div>
                <p className="mt-2.5 text-sm font-semibold text-foreground">
                  Everything&apos;s in the cart
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Add another item above or restore your recurring staples.
                </p>
                {recurringCheckedCount > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRestoreRecurring}
                    className="mt-3.5"
                  >
                    <RotateCcw className="size-3.5" />
                    Restore {recurringCheckedCount} recurring
                  </Button>
                )}
              </>
            ) : (
              <>
                <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <ShoppingBasket className="size-5" />
                </div>
                <p className="mt-2.5 text-sm font-semibold text-foreground">
                  Your shopping list is empty
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Start typing above to add your first item.
                </p>
              </>
            )}
          </div>
        )}

        {checked.length > 0 && (
          <>
            <Separator />

            <Collapsible open={checkedOpen} onOpenChange={setCheckedOpen}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center min-w-0">
                  <CollapsibleTrigger asChild>
                    <button
                      type="button"
                      className="group inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-1 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      <ChevronDown
                        className={cn(
                          "size-4 shrink-0 transition-transform duration-150 ease-out motion-reduce:transition-none",
                          !checkedOpen && "-rotate-90",
                        )}
                      />
                      <span className="truncate">Checked</span>
                      <Badge variant="secondary" className="tabular-nums">
                        {checked.length}
                      </Badge>
                    </button>
                  </CollapsibleTrigger>
                </h2>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={recurringCheckedCount === 0}
                  onClick={handleRestoreRecurring}
                  className="h-8 shrink-0 gap-1.5 rounded-lg px-2.5 sm:px-3"
                >
                  <RotateCcw className="size-3.5" />
                  <span className="sm:hidden">Restore</span>
                  <span className="hidden sm:inline">Restore recurring</span>
                  {recurringCheckedCount > 0 && (
                    <Badge
                      variant="amber"
                      className="px-1.5 py-0 text-[11px] tabular-nums"
                    >
                      {recurringCheckedCount}
                    </Badge>
                  )}
                </Button>
              </div>

              <CollapsibleContent className="mt-1.5 sm:mt-2">
                <ul className="flex w-full flex-col divide-y divide-border/45 sm:divide-y-0 sm:gap-0.5 opacity-85">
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
              </CollapsibleContent>
            </Collapsible>
          </>
        )}
      </CardContent>
    </Card>
  );
}
