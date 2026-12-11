import * as React from "react";
import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-10 w-full min-w-0 rounded-xl border border-input bg-background px-3.5 py-2 text-base sm:text-sm text-foreground shadow-xs transition-[color,background-color,border-color,box-shadow] duration-150 ease-out outline-none",
        "placeholder:text-muted-foreground/75 selection:bg-primary/20 selection:text-foreground",
        "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20",
        "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
