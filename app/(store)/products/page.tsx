import type { Metadata } from "next";
import { Suspense } from "react";

import { ProductResults, ProductResultsSkeleton } from "@/components/store/product-results";
import type { RawSearchParams } from "@/lib/search-params";

export const metadata: Metadata = {
  title: "Shop all",
  description: "Every product in the Aurora catalogue, filterable by brand, price and rating.",
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const params = await searchParams;

  return (
    <div className="container-page py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Shop all</h1>
        <p className="text-ink-2 mt-2 max-w-xl text-sm leading-relaxed">
          The whole catalogue in one place. Narrow it down by brand, price, rating or availability —
          every filter is reflected in the URL, so you can bookmark or share the result.
        </p>
      </header>

      {/* Suspense boundary is required: the filter controls read useSearchParams. */}
      <Suspense fallback={<ProductResultsSkeleton />}>
        <ProductResults params={params} />
      </Suspense>
    </div>
  );
}
