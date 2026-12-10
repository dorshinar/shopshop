import React from "react";
import {
  Combobox as ComboboxBase,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
} from "@headlessui/react";
import Input from "./input";
import { Item } from "@/db/schema";

interface ComboboxProps {
  options: Item[];
  value: string;
  onChange: (value: string) => void;
  name?: string;
  label: string;
  ref?: React.Ref<HTMLInputElement>;
}

export function Combobox({
  options,
  value,
  onChange,
  name,
  label,
  ref,
}: ComboboxProps) {
  const normalizedQuery = value.trim().toLowerCase();
  const filtered = options.filter((option) =>
    option.name.toLowerCase().includes(normalizedQuery),
  );
  const filteredContainsQuery = filtered.some(
    (item) => item.name.toLowerCase() === normalizedQuery,
  );

  return (
    <ComboboxBase
      value={value}
      onChange={(nextValue: string | null) => onChange(nextValue ?? "")}
      name={name}
    >
      <div className="relative grow">
        <ComboboxInput
          displayValue={(item: string) => item}
          onChange={(event) => onChange(event.target.value)}
          aria-label={label}
          as={Input}
          ref={ref}
          dir="auto"
          autoComplete="off"
          fullWidth
          textEllipsis
          border
        />
        <ComboboxOptions
          transition
          className="absolute mt-2 max-h-60 w-full overflow-auto rounded-lg bg-white shadow-xl ring-1 ring-slate-200 dark:ring-slate-700 dark:bg-slate-800 z-10 transition duration-100 ease-out data-closed:scale-95 data-closed:opacity-0 empty:invisible"
        >
          {value.trim().length > 0 && !filteredContainsQuery && (
            <Option value={value.trim()} />
          )}
          {filtered.map((option) => (
            <Option value={option.name} key={option.id} />
          ))}
        </ComboboxOptions>
      </div>
    </ComboboxBase>
  );
}

function Option({ value }: { value: string }) {
  return (
    <ComboboxOption
      value={value}
      className="flex flex-row-reverse px-3 py-2 text-slate-700 dark:text-slate-200 cursor-pointer transition-colors data-focus:bg-sky-50 data-focus:text-sky-700 dark:data-focus:bg-sky-900/50 dark:data-focus:text-sky-300 data-selected:bg-slate-100 dark:data-selected:bg-slate-700"
    >
      {value}
    </ComboboxOption>
  );
}
