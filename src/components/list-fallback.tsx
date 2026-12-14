"use client";

import { useSyncExternalStore } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  ShoppingBasket,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ListSkeleton } from "./list-skeleton";
import {
  getCachedItemsSnapshot,
  getServerCachedItemsSnapshot,
  subscribeCachedItems,
} from "./items-cache";
import type { OptimisticItem } from "./optimistic-items";

function PreviewRow({ item }: { item: OptimisticItem }) {
  return (
    <li className="flex items-center gap-1 sm:gap-2 py-1.5 sm:py-1.5 px-0.5 sm:px-1.5 sm:rounded-xl">
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex size-8 shrink-0 items-center justify-center rounded-lg",
          item.recurring
            ? "bg-amber-500/15 text-amber-600 ring-1 ring-amber-500/25 dark:text-amber-400"
            : "text-muted-foreground/45 sm:opacity-45",
        )}
      >
        <Repeat className="size-3.5 sm:size-4" />
      </span>

      <span
        aria-hidden="true"
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground/45 sm:opacity-0"
      >
        <Trash2 className="size-3.5 sm:size-4" />
      </span>

      <span
        dir="auto"
        className={cn(
          "min-w-0 flex-1 truncate rounded-lg border border-transparent px-1.5 sm:px-2.5 py-1 text-base sm:text-[15px]",
          item.checked
            ? "font-normal text-muted-foreground line-through decoration-muted-foreground/50"
            : "font-medium text-foreground",
        )}
      >
        {item.name}
      </span>

      <div className="flex size-9 sm:size-8 shrink-0 items-center justify-center">
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex size-6 sm:size-5 items-center justify-center rounded-full border",
            item.checked
              ? "border-primary bg-primary text-primary-foreground"
              : "border-input bg-background/80",
          )}
        >
          {item.checked && <Check className="size-3.5 stroke-[2.75]" />}
        </span>
      </div>
    </li>
  );
}

export function ListFallback() {
  const cachedItems = useSyncExternalStore(
    subscribeCachedItems,
    getCachedItemsSnapshot,
    getServerCachedItemsSnapshot,
  );

  if (cachedItems === null) {
    return <ListSkeleton />;
  }

  const unchecked = cachedItems.filter((item) => !item.checked);
  const checked = cachedItems.filter((item) => item.checked);
  const recurringCheckedCount = checked.filter((item) => item.recurring).length;
  const allDone = cachedItems.length > 0 && unchecked.length === 0;

  return (
    <Card
      aria-busy="true"
      className="w-full max-w-xl shadow-md shadow-black/[0.03] dark:shadow-black/25"
    >
      <CardHeader className="p-3.5 pb-3 sm:p-6 sm:pb-4">
        <div className="flex items-center gap-2">
          <div className="relative grow min-w-0">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/70"
            />
            <input
              type="text"
              disabled
              readOnly
              placeholder="Add an item..."
              aria-label="Add item to list"
              className="flex h-10 sm:h-11 w-full rounded-xl border border-border/80 bg-muted/45 pl-9 pr-8 text-base sm:text-sm text-foreground placeholder:text-muted-foreground/70 opacity-75"
            />
          </div>
          <Button
            type="button"
            disabled
            aria-label="Add item"
            className="h-10 sm:h-11 rounded-xl px-3 sm:px-4"
          >
            <Plus className="size-4.5 stroke-[2.5]" />
            <span className="hidden sm:inline">Add</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-4 px-3.5 pb-4 sm:gap-5 sm:px-6 sm:pb-6">
        {unchecked.length > 0 ? (
          <ul className="flex w-full flex-col divide-y divide-border/55 sm:divide-y-0 sm:gap-0.5">
            {unchecked.map((item) => (
              <PreviewRow key={item.id} item={item} />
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

            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center min-w-0">
                  <span className="inline-flex items-center gap-1.5 rounded-lg px-1 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <ChevronDown className="size-4 shrink-0" />
                    <span className="truncate">Checked</span>
                    <Badge variant="secondary" className="tabular-nums">
                      {checked.length}
                    </Badge>
                  </span>
                </h2>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled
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

              <div className="mt-1.5 sm:mt-2">
                <ul className="flex w-full flex-col divide-y divide-border/45 sm:divide-y-0 sm:gap-0.5 opacity-85">
                  {checked.map((item) => (
                    <PreviewRow key={item.id} item={item} />
                  ))}
                </ul>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
