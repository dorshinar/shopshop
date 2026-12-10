import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function ListSkeleton() {
  return (
    <Card className="w-full max-w-xl">
      <CardHeader className="gap-3 p-3.5 pb-3 sm:gap-4 sm:p-6 sm:pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-18 rounded-full" />
            <Skeleton className="h-4 w-20" />
          </div>
          <Skeleton className="h-4 w-8" />
        </div>
        <Skeleton className="h-1.5 w-full rounded-full" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 sm:h-11 flex-1 rounded-xl" />
          <Skeleton className="h-10 sm:h-11 w-11 sm:w-16 rounded-xl" />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-1.5 px-3.5 pb-4 sm:gap-2 sm:px-6 sm:pb-6">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex items-center gap-2 px-1 py-2">
            <Skeleton className="size-8 rounded-lg" />
            <Skeleton className="h-5 flex-1 rounded-md" />
            <Skeleton className="size-5 rounded-full" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
