import { Plus, Upload } from "lucide-react";

import { ProductsTable } from "@/components/admin/products-table";
import { SavedToast } from "@/components/admin/saved-toast";
import { ButtonLink } from "@/components/ui/button";
import { allProducts, listCategories } from "@/lib/store";
import { formatNumber } from "@/lib/utils";

export const metadata = { title: "Products" };

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const [{ saved }, products, categories] = await Promise.all([
    searchParams,
    allProducts(),
    listCategories(),
  ]);

  return (
    <div className="space-y-5">
      <SavedToast message={saved ? `“${saved}” saved` : null} />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
          <p className="text-ink-2 mt-1 text-sm">
            {formatNumber(products.length)} products in the catalogue.
          </p>
        </div>
        <div className="flex gap-2">
          <ButtonLink href="/admin/import" variant="outline" size="sm">
            <Upload className="size-3.5" /> Import CSV
          </ButtonLink>
          <ButtonLink href="/admin/products/new" variant="primary" size="sm">
            <Plus className="size-3.5" /> New product
          </ButtonLink>
        </div>
      </div>

      <ProductsTable
        products={products}
        categories={categories.map((c) => ({ slug: c.slug, name: c.name }))}
      />
    </div>
  );
}
