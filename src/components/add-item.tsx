import { useState } from "react";
import { Item } from "@/db/schema";
import { IconButton } from "./icon-button";
import { PlusIcon } from "@radix-ui/react-icons";
import { Combobox } from "./combobox";

interface Props {
  items: Item[];
  onItemAdded: (name: string) => void;
}

export function AddItem({ items, onItemAdded }: Props) {
  const [value, setValue] = useState("");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();

        const trimmed = value.trim();
        if (trimmed.length === 0) {
          return;
        }

        setValue("");
        onItemAdded(trimmed);
      }}
      className="mt-1 w-full"
    >
      <div className="flex items-center gap-2">
        <span className="min-h-11 min-w-11 md:min-h-4 md:min-w-4" />
        <span className="min-h-11 min-w-11 md:min-h-4 md:min-w-4" />
        <Combobox
          name="item"
          value={value}
          onChange={setValue}
          label="add item to list"
          options={items}
        />
        <IconButton
          type="submit"
          aria-label="add item"
          Icon={PlusIcon}
          size="small"
        />
      </div>
    </form>
  );
}
