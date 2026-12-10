import { Suspense } from "react";
import { Header } from "@/components/header";
import { ListSkeleton } from "@/components/list-skeleton";
import { ListsWrapper } from "@/components/lists-wrapper";
import { getDb } from "@/db/db";
import { items as itemsTable } from "@/db/schema";

export const dynamic = "force-dynamic";

export default function Home() {
  const items = getDb().select().from(itemsTable).orderBy(itemsTable.name);

  return (
    <>
      <Header>My Fucking Shopping List</Header>
      <main className="flex flex-col items-center px-2.5 py-3 sm:px-6 sm:py-8">
        <Suspense fallback={<ListSkeleton />}>
          <ListsWrapper itemsPromise={items} />
        </Suspense>
      </main>
    </>
  );
}
