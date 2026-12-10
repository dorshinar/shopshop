import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function ListSkeleton() {
  return (
    <Card className="w-full max-w-xl">
      <CardHeader className="gap-4 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-4 w-24" />
          </div>
          <Skeleton className="h-4 w-8" />
        </div>
        <Skeleton className="h-1.5 w-full rounded-full" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-11 flex-1 rounded-xl" />
          <Skeleton className="h-11 w-16 rounded-xl" />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex items-center gap-2.5 px-1.5 py-2">
            <Skeleton className="size-8 rounded-lg" />
            <Skeleton className="h-5 flex-1 rounded-md" />
            <Skeleton className="size-5 rounded-full" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
