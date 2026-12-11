import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function ListSkeleton() {
  return (
    <Card className="w-full max-w-xl">
      <CardHeader className="p-3.5 pb-3 sm:p-6 sm:pb-4">
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 sm:h-11 flex-1 rounded-xl" />
          <Skeleton className="h-10 sm:h-11 w-11 sm:w-16 rounded-xl" />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 px-3.5 pb-4 sm:gap-5 sm:px-6 sm:pb-6">
        <div className="flex w-full flex-col divide-y divide-border/55 sm:divide-y-0 sm:gap-0.5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center gap-1 sm:gap-2 py-1.5 px-0.5 sm:px-1.5"
            >
              <Skeleton className="size-8 shrink-0 rounded-lg" />
              <Skeleton className="size-8 shrink-0 rounded-lg" />
              <Skeleton className="mx-1.5 sm:mx-2.5 h-5 flex-1 rounded-md" />
              <div className="flex size-9 sm:size-8 shrink-0 items-center justify-center">
                <Skeleton className="size-6 sm:size-5 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
