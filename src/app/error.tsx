"use client";

import { useEffect } from "react";
import { AlertCircle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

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
      <Card className="w-full max-w-md text-center">
        <CardContent className="flex flex-col items-center gap-3 pt-6">
          <div className="flex size-11 items-center justify-center rounded-full bg-destructive/12 text-destructive">
            <AlertCircle className="size-5" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">
            Something went wrong
          </h2>
          <p className="text-sm text-muted-foreground">
            Could not load your shopping list. Please try again.
          </p>
          <Button type="button" onClick={reset} className="mt-2">
            <RotateCw className="size-4" />
            Try again
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
