"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Item } from "@/db/schema";
import { Button } from "@/components/ui/button";
import { Combobox } from "./combobox";

interface Props {
  items: Item[];
  onItemAdded: (name: string) => void;
}

export function AddItem({ items, onItemAdded }: Props) {
  const [value, setValue] = useState("");

  function submit(rawValue: string) {
    const trimmed = rawValue.trim();
    if (trimmed.length === 0) {
      return;
    }

    setValue("");
    onItemAdded(trimmed);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(value);
      }}
      className="w-full"
    >
      <div className="flex items-center gap-2">
        <Combobox
          name="item"
          value={value}
          onChange={setValue}
          onSelectOption={submit}
          label="Add item to list"
          options={items}
        />
        <Button
          type="submit"
          disabled={value.trim().length === 0}
          aria-label="Add item"
          className="h-10 sm:h-11 rounded-xl px-3 sm:px-4"
        >
          <Plus className="size-4.5 stroke-[2.5]" />
          <span className="hidden sm:inline">Add</span>
        </Button>
      </div>
    </form>
  );
}
