import * as React from "react";
import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "bg-muted animate-pulse motion-reduce:animate-none rounded-lg",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
