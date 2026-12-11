"use client";

import { useRef, useState } from "react";
import { Repeat, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { MAX_ITEM_NAME_LENGTH } from "@/api/validation";
import { Item } from "@/db/schema";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface Props {
  item: Item;
  onToggleChecked: (id: string, checked: boolean) => void;
  onDelete: (id: string) => void;
  onToggleRecurring: (id: string, recurring: boolean) => void;
  onRename: (id: string, name: string) => Promise<boolean>;
}

export function ListItem({
  item,
  onToggleChecked,
  onDelete,
  onToggleRecurring,
  onRename,
}: Props) {
  const [draftName, setDraftName] = useState(item.name);
  const [syncedName, setSyncedName] = useState(item.name);
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelledRef = useRef(false);

  if (item.name !== syncedName) {
    setSyncedName(item.name);
    setDraftName(item.name);
  }

  async function commitRename() {
    const trimmed = draftName.trim();
    if (trimmed.length === 0) {
      setDraftName(item.name);
      toast.error("Item name cannot be empty");
      return;
    }

    if (trimmed === item.name) {
      setDraftName(item.name);
      return;
    }

    setDraftName(trimmed);
    const ok = await onRename(item.id, trimmed);
    if (!ok) {
      setDraftName(item.name);
    }
  }

  return (
    <li className="group flex items-center gap-1 sm:gap-2 py-1.5 sm:py-1.5 px-0.5 sm:px-1.5 sm:rounded-xl transition-colors sm:hover:bg-muted/60 focus-within:bg-muted/40">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => onToggleRecurring(item.id, !item.recurring)}
            aria-pressed={item.recurring}
            aria-label={`set ${item.name} as ${
              item.recurring ? "non-recurring" : "recurring"
            }`}
            className={cn(
              "relative size-8 rounded-lg transition-[color,background-color,opacity,transform] duration-150 ease-out before:absolute before:-inset-y-1.5 before:-inset-x-0.5 before:content-['']",
              item.recurring
                ? "bg-amber-500/15 text-amber-600 ring-1 ring-amber-500/25 hover:bg-amber-500/25 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300"
                : "text-muted-foreground/45 hover:text-foreground sm:opacity-45 sm:group-hover:opacity-100 sm:focus-visible:opacity-100",
            )}
          >
            <Repeat className="size-3.5 sm:size-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {item.recurring ? "Recurring staple" : "Mark as recurring"}
        </TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => onDelete(item.id)}
            aria-label={`delete ${item.name}`}
            className="relative size-8 rounded-lg text-muted-foreground/45 transition-[color,background-color,opacity,transform] duration-150 ease-out before:absolute before:-inset-y-1.5 before:-inset-x-0.5 before:content-[''] hover:bg-destructive/10 hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
          >
            <Trash2 className="size-3.5 sm:size-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Delete item</TooltipContent>
      </Tooltip>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          inputRef.current?.blur();
        }}
        className="min-w-0 flex-1"
      >
        <input
          ref={inputRef}
          dir="auto"
          name="name"
          value={draftName}
          onChange={(e) => setDraftName(e.target.value)}
          onBlur={() => {
            if (cancelledRef.current) {
              cancelledRef.current = false;
              return;
            }
            void commitRename();
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              cancelledRef.current = true;
              setDraftName(item.name);
              e.currentTarget.blur();
            }
          }}
          autoComplete="off"
          enterKeyHint="done"
          maxLength={MAX_ITEM_NAME_LENGTH}
          title={item.name}
          aria-label={`edit ${item.name} name`}
          className={cn(
            "w-full truncate rounded-lg border border-transparent bg-transparent px-1.5 sm:px-2.5 py-1 text-base sm:text-[15px] transition-[background-color,border-color,box-shadow] duration-150 ease-out outline-none",
            "focus:border-input focus:bg-background focus:ring-2 focus:ring-ring/20",
            "selection:bg-primary/20",
            item.checked
              ? "font-normal text-muted-foreground line-through decoration-muted-foreground/50"
              : "font-medium text-foreground",
          )}
        />
      </form>

      <div className="flex size-9 sm:size-8 shrink-0 items-center justify-center">
        <Checkbox
          checked={item.checked}
          onCheckedChange={(checked) =>
            onToggleChecked(item.id, checked === true)
          }
          aria-label={`toggle ${item.name} ${
            item.checked ? "unchecked" : "checked"
          }`}
        />
      </div>
    </li>
  );
}
