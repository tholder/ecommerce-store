import type { ProductQuery, SortKey } from "@/lib/store";

export type RawSearchParams = Record<string, string | string[] | undefined>;

const SORT_KEYS: SortKey[] = [
  "featured",
  "newest",
  "price-asc",
  "price-desc",
  "rating",
  "name-asc",
  "stock-asc",
];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Multi-value params arrive either repeated (`?brand=a&brand=b`) or comma-joined. */
function many(value: string | string[] | undefined): string[] {
  if (!value) return [];
  const parts = Array.isArray(value) ? value : [value];
  return parts.flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean);
}

function num(value: string | string[] | undefined): number | undefined {
  const raw = first(value);
  if (raw == null || raw === "") return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

/** Translates URL query params into a store query. Unknown values are ignored. */
export function parseProductQuery(
  params: RawSearchParams,
  defaults: Partial<ProductQuery> = {},
): ProductQuery {
  const sortRaw = first(params.sort) as SortKey | undefined;

  return {
    ...defaults,
    search: first(params.q) || defaults.search,
    brands: many(params.brand),
    tags: many(params.tag),
    subcategory: first(params.sub) || defaults.subcategory,
    // Price params are in whole pounds in the URL; the store works in pence.
    minPrice: num(params.min) != null ? num(params.min)! * 100 : undefined,
    maxPrice: num(params.max) != null ? num(params.max)! * 100 : undefined,
    minRating: num(params.rating),
    inStockOnly: first(params.stock) === "1",
    onSaleOnly: first(params.sale) === "1",
    sort: sortRaw && SORT_KEYS.includes(sortRaw) ? sortRaw : (defaults.sort ?? "featured"),
    page: Math.max(1, num(params.page) ?? 1),
    perPage: defaults.perPage ?? 24,
  };
}

/** Number of user-applied filters, for the "clear all" affordance. */
export function countActiveFilters(params: RawSearchParams): number {
  let n = 0;
  n += many(params.brand).length;
  n += many(params.tag).length;
  if (first(params.sub)) n += 1;
  if (first(params.min) || first(params.max)) n += 1;
  if (first(params.rating)) n += 1;
  if (first(params.stock) === "1") n += 1;
  if (first(params.sale) === "1") n += 1;
  return n;
}

export const SORT_LABELS: { value: SortKey; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
  { value: "name-asc", label: "Name: A–Z" },
];
