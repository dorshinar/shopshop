import { useRef, useState } from "react";
import Input from "./input";
import { SymbolIcon, TrashIcon } from "@radix-ui/react-icons";
import { Checkbox } from "./checkbox";
import { Item } from "@/db/schema";
import { IconButton } from "./icon-button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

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
    <li className="mt-1 flex items-center justify-end gap-2 first:mt-0 p-2 -mx-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
      <div className="flex items-center">
        <Checkbox
          checked={item.recurring}
          onCheckedChange={(checked) =>
            onToggleRecurring(item.id, checked === true)
          }
          aria-label={`set ${item.name} as ${
            item.recurring ? "non-recurring" : "recurring"
          }`}
          className="group p-2 md:p-0"
        >
          <SymbolIcon
            className={cn(
              "h-5 w-5 md:h-4 md:w-4",
              "group-data-[state='checked']:opacity-100 group-data-[state='unchecked']:opacity-50",
              "transition-opacity",
            )}
          />
        </Checkbox>
      </div>
      <div className="flex items-center text-center">
        <IconButton
          type="button"
          onClick={() => onDelete(item.id)}
          aria-label={`delete ${item.name}`}
          Icon={TrashIcon}
        />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          inputRef.current?.blur();
        }}
        className="grid shrink-0 grow basis-20 place-items-center"
      >
        <Input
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
          fullWidth
          textEllipsis
          autoComplete="off"
          secondary={item.checked}
          aria-label={`edit ${item.name} name`}
        />
      </form>
      <div className="flex items-center">
        <Checkbox
          checked={item.checked}
          onCheckedChange={(checked) =>
            onToggleChecked(item.id, checked === true)
          }
          aria-label={`toggle ${item.name} ${
            item.checked ? "unchecked" : "checked"
          }`}
          border
        />
      </div>
    </li>
  );
}
