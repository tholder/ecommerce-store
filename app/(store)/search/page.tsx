import type { Metadata } from "next";
import { Suspense } from "react";

import { ProductResults, ProductResultsSkeleton } from "@/components/store/product-results";
import type { RawSearchParams } from "@/lib/search-params";

export const metadata: Metadata = {
  title: "Search",
  robots: { index: false },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q : "";

  return (
    <div className="container-page py-10">
      <header className="mb-8">
        <p className="text-accent text-xs font-semibold tracking-[0.14em] uppercase">Search</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          {query ? <>Results for “{query}”</> : "Search the catalogue"}
        </h1>
      </header>

      <Suspense key={query} fallback={<ProductResultsSkeleton />}>
        <ProductResults params={params} emptyHref="/search" />
      </Suspense>
    </div>
  );
}
