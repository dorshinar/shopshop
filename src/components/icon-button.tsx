import React from "react";
import { cn } from "@/lib/utils";

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  Icon: React.ComponentType<{
    className?: string;
  }>;
  size?: "large" | "small";
  ref?: React.Ref<HTMLButtonElement>;
}

export function IconButton({
  Icon,
  size = "large",
  className,
  ref,
  ...props
}: Props) {
  return (
    <button
      className={cn(
        "cursor-pointer grid place-items-center rounded-md outline-offset-2 outline-sky-600 focus-visible:outline-1 transition-colors text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed",
        size === "large" ? "h-11 w-11 md:h-6 md:w-6" : "h-8 w-8 md:h-6 md:w-6",
        className,
      )}
      ref={ref}
      {...props}
    >
      <Icon className="h-5 w-5 md:h-4 md:w-4" />
    </button>
  );
}
