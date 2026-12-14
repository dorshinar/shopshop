import { Suspense } from "react";
import { connection } from "next/server";
import { Header } from "@/components/header";
import { ListFallback } from "@/components/list-fallback";
import { ListsWrapper } from "@/components/lists-wrapper";
import { getItems } from "@/db/queries";

async function ShoppingList() {
  if (!process.env.POSTGRES_URL) {
    // Allow builds without database credentials (e.g. CI) to prerender the static shell
    // and resolve items at request time. When POSTGRES_URL is available at build time
    // (e.g. Vercel deployments), the full page is prerendered and served from the edge.
    await connection();
  }

  const items = await getItems();
  return <ListsWrapper items={items} />;
}

export default function Home() {
  return (
    <>
      <Header>My Fucking Shopping List</Header>
      <main className="flex flex-col items-center px-2.5 py-3 sm:px-6 sm:py-8">
        <Suspense fallback={<ListFallback />}>
          <ShoppingList />
        </Suspense>
      </main>
    </>
  );
}
