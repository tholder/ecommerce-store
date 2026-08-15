import { PackageSearch } from "lucide-react";

import {
  ActiveFilters,
  FilterSidebar,
  MobileFilterButton,
  SortSelect,
} from "@/components/store/filters";
import { Pagination } from "@/components/store/pagination";
import { ProductCardSkeleton, ProductGrid } from "@/components/store/product-card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/primitives";
import { countActiveFilters, parseProductQuery, type RawSearchParams } from "@/lib/search-params";
import { getFacets, listProducts } from "@/lib/store";
import { formatNumber } from "@/lib/utils";

/**
 * Faceted results grid, shared by /products, /collections/[slug] and /search.
 * Renders on the server; only the filter controls themselves are client-side.
 */
export async function ProductResults({
  params,
  fixedCategory,
  emptyHref = "/products",
}: {
  params: RawSearchParams;
  fixedCategory?: string;
  emptyHref?: string;
}) {
  const query = parseProductQuery(params, { category: fixedCategory });
  const [{ items, total, page, pageCount }, facets] = await Promise.all([
    listProducts(query),
    getFacets(query),
  ]);
  const activeCount = countActiveFilters(params);

  return (
    <div className="grid gap-8 lg:grid-cols-[15rem_1fr] xl:gap-12">
      <aside className="hidden lg:block">
        <div className="sticky top-24">
          <FilterSidebar facets={facets} />
        </div>
      </aside>

      <div>
        <div className="border-line mb-6 flex flex-wrap items-center justify-between gap-3 border-b pb-4">
          <div className="flex items-center gap-3">
            <MobileFilterButton facets={facets} activeCount={activeCount} />
            <p className="text-ink-2 text-sm">
              <span className="text-ink tabular font-semibold">{formatNumber(total)}</span>{" "}
              {total === 1 ? "product" : "products"}
            </p>
          </div>
          <SortSelect />
        </div>

        {activeCount > 0 && (
          <div className="mb-6">
            <ActiveFilters />
          </div>
        )}

        {items.length === 0 ? (
          <EmptyState
            icon={<PackageSearch className="size-8" />}
            title="Nothing matches those filters"
            description="Try widening the price range, or clearing a couple of the filters you've applied."
            action={
              <ButtonLink href={emptyHref} variant="primary">
                Clear all filters
              </ButtonLink>
            }
          />
        ) : (
          <>
            <ProductGrid products={items} />
            <div className="mt-12">
              <Pagination page={page} pageCount={pageCount} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function ProductResultsSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[15rem_1fr] xl:gap-12">
      <div className="hidden space-y-6 lg:block">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="space-y-2">
            <div className="skeleton h-3 w-20" />
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-4/5" />
          </div>
        ))}
      </div>
      <div>
        <div className="skeleton mb-6 h-9 w-full" />
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 12 }, (_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
