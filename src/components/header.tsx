import Link from "next/link";
import React from "react";

export function Header({ children }: React.PropsWithChildren) {
  return (
    <header className="bg-white/80 backdrop-blur-sm p-4 pt-[calc(env(safe-area-inset-top)+1rem)] shadow-sm dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700">
      <h1 className="flex text-xl font-semibold">
        <Link
          href="/"
          className="rounded-sm px-2 text-slate-700 dark:text-slate-50"
        >
          {children}
        </Link>
      </h1>
    </header>
  );
}
