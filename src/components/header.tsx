import Link from "next/link";
import React from "react";
import { ShoppingCart } from "lucide-react";

export function Header({ children }: React.PropsWithChildren) {
  return (
    <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 backdrop-blur-xl pt-[calc(env(safe-area-inset-top)+0.625rem)] pb-2.5 sm:pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:pb-3">
      <div className="mx-auto flex w-full max-w-xl items-center px-3.5 sm:px-6">
        <h1 className="flex items-center min-w-0">
          <Link
            href="/"
            className="group inline-flex items-center gap-2.5 sm:gap-3 rounded-xl py-0.5 text-base sm:text-xl font-semibold tracking-tight text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <span
              aria-hidden="true"
              className="flex size-8 sm:size-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary ring-1 ring-primary/20 transition-transform group-hover:scale-105"
            >
              <ShoppingCart className="size-4 sm:size-4.5 stroke-[2.25]" />
            </span>
            <span className="truncate">{children}</span>
          </Link>
        </h1>
      </div>
    </header>
  );
}
