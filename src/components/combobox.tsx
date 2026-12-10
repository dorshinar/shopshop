"use client";

import React from "react";
import {
  Combobox as ComboboxBase,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
} from "@headlessui/react";
import { Plus, Repeat, Search, X } from "lucide-react";
import { Item } from "@/db/schema";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface ComboboxProps {
  options: Item[];
  value: string;
  onChange: (value: string) => void;
  onSelectOption: (value: string) => void;
  name?: string;
  label: string;
  placeholder?: string;
}

export function Combobox({
  options,
  value,
  onChange,
  onSelectOption,
  name,
  label,
  placeholder = "Add an item...",
}: ComboboxProps) {
  const trimmed = value.trim();
  const normalizedQuery = trimmed.toLowerCase();
  const filtered = options.filter((option) =>
    option.name.toLowerCase().includes(normalizedQuery),
  );
  const hasExactMatch = filtered.some(
    (item) => item.name.toLowerCase() === normalizedQuery,
  );

  return (
    <ComboboxBase
      value={value}
      onChange={(nextValue: string | null) => {
        if (nextValue && nextValue.trim().length > 0) {
          onSelectOption(nextValue);
        }
      }}
      name={name}
    >
      <div className="relative grow min-w-0">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/70"
        />
        <ComboboxInput
          displayValue={(item: string) => item}
          onChange={(event) => onChange(event.target.value)}
          aria-label={label}
          placeholder={placeholder}
          as={Input}
          dir="auto"
          autoComplete="off"
          className="h-10 sm:h-11 rounded-xl bg-muted/45 pl-9 pr-8 border-border/80 focus-visible:bg-background"
        />
        {value.length > 0 && (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear item input"
            className="absolute right-2 top-1/2 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
        <ComboboxOptions
          transition
          className="absolute left-0 right-0 z-30 mt-1.5 max-h-56 sm:max-h-64 overflow-auto rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-xl transition duration-100 ease-out data-closed:scale-95 data-closed:opacity-0 empty:invisible"
        >
          {trimmed.length > 0 && !hasExactMatch && (
            <ComboboxOption
              value={trimmed}
              className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors data-focus:bg-accent data-focus:text-accent-foreground"
            >
              <span className="flex min-w-0 items-center gap-2 font-medium">
                <Plus className="size-4 shrink-0 text-primary" />
                <span className="truncate">Add &ldquo;{trimmed}&rdquo;</span>
              </span>
              <Badge variant="blue" className="text-[11px] px-1.5 py-0">
                New
              </Badge>
            </ComboboxOption>
          )}
          {filtered.map((option) => (
            <ComboboxOption
              value={option.name}
              key={option.id}
              className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors data-focus:bg-accent data-focus:text-accent-foreground"
            >
              <span className="flex items-center gap-1 shrink-0">
                {option.recurring && (
                  <Badge variant="amber" className="px-1.5 py-0 text-[11px]">
                    <Repeat className="size-3" />
                  </Badge>
                )}
                <Badge
                  variant={option.checked ? "outline" : "secondary"}
                  className="px-1.5 py-0 text-[11px]"
                >
                  {option.checked ? "Restore" : "On list"}
                </Badge>
              </span>
              <span dir="auto" className="truncate font-medium">
                {option.name}
              </span>
            </ComboboxOption>
          ))}
        </ComboboxOptions>
      </div>
    </ComboboxBase>
  );
}
