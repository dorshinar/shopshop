import React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  fullWidth?: boolean;
  textEllipsis?: boolean;
  border?: boolean;
  secondary?: boolean;
  ref?: React.Ref<HTMLInputElement>;
}

export default function Input({
  fullWidth,
  textEllipsis,
  border = false,
  secondary,
  className,
  ref,
  ...rest
}: InputProps) {
  return (
    <input
      className={cn(
        "rounded-md text-start bg-transparent focus:outline-none focus:ring-2 focus:ring-sky-500/30 transition-all px-2 py-1 -mx-2 -my-1 dark:border-b-slate-50 selection:bg-sky-200 dark:selection:bg-sky-600",
        fullWidth && "w-full",
        textEllipsis && "text-ellipsis whitespace-pre",
        border &&
          "border-b border-b-slate-300 dark:border-b-slate-600 focus:border-b-sky-500",
        secondary && "text-slate-400 line-through dark:text-slate-500",
        className,
      )}
      ref={ref}
      {...rest}
    />
  );
}
