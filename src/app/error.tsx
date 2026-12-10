"use client";

import { useEffect } from "react";
import { Button } from "@/components/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-lg dark:border-slate-700 dark:bg-slate-800">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
          Something went wrong
        </h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Could not load your shopping list. Please try again.
        </p>
        <div className="mt-4 flex justify-center">
          <Button type="button" onClick={reset}>
            Try again
          </Button>
        </div>
      </div>
    </main>
  );
}
