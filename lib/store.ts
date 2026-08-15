import "server-only";

import { CATEGORIES, SEED_PRODUCTS, slugify } from "@/lib/data/catalog";
import { SEED_ORDERS } from "@/lib/data/orders";
import type { Category, Order, OrderStatus, Product, ProductStatus } from "@/lib/types";

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * In-memory data layer
 * ─────────────────────────────────────────────────────────────────────────────
 * This project ships without a database on purpose. Everything below is a
 * process-local store seeded from `lib/data/*`.
 *
 * WHAT THIS MEANS ON VERCEL: each serverless instance gets its own copy. Writes
 * (admin edits, CSV imports, orders) are visible immediately to the instance
 * that handled them, and are lost when that instance is recycled. That is fine
 * for a demo and clearly signposted in the admin UI.
 *
 * TO MAKE IT REAL: every read/write in the app goes through the functions in
 * this file and nothing else. Swap the bodies for Postgres/Prisma/Drizzle calls
 * (make them async — the callers already await) and the rest of the app is
 * unchanged.
 */

interface Db {
  products: Map<string, Product>;
  orders: Map<string, Order>;
}

/**
 * Deep copy on the way out so callers can never mutate the store by reference.
 * Wrapped rather than passing `structuredClone` directly to `.map`, whose index
 * argument collides with structuredClone's options parameter.
 */
const clone = <T,>(value: T): T => structuredClone(value);

// Survives dev-server hot reloads, which would otherwise reset on every save.
const globalForDb = globalThis as unknown as { __auroraDb?: Db };

function createDb(): Db {
  return {
    products: new Map(SEED_PRODUCTS.map((p) => [p.id, structuredClone(p)])),
    orders: new Map(SEED_ORDERS.map((o) => [o.id, structuredClone(o)])),
  };
}

function db(): Db {
  if (!globalForDb.__auroraDb) globalForDb.__auroraDb = createDb();
  return globalForDb.__auroraDb;
}

/* ── Products ─────────────────────────────────────────────────────────────── */

export interface ProductQuery {
  category?: string;
  subcategory?: string;
  brands?: string[];
  tags?: string[];
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  onSaleOnly?: boolean;
  minRating?: number;
  status?: ProductStatus | "all";
  sort?: SortKey;
  page?: number;
  perPage?: number;
}

export type SortKey =
  | "featured"
  | "newest"
  | "price-asc"
  | "price-desc"
  | "rating"
  | "name-asc"
  | "stock-asc";

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  perPage: number;
  pageCount: number;
}

function matchesQuery(p: Product, q: ProductQuery): boolean {
  const status = q.status ?? "active";
  if (status !== "all" && p.status !== status) return false;
  if (q.category && p.category !== q.category) return false;
  if (q.subcategory && p.subcategory !== q.subcategory) return false;
  if (q.brands?.length && !q.brands.includes(p.brand)) return false;
  if (q.tags?.length && !q.tags.some((t) => p.tags.includes(t))) return false;
  if (q.minPrice != null && p.price < q.minPrice) return false;
  if (q.maxPrice != null && p.price > q.maxPrice) return false;
  if (q.inStockOnly && p.stock <= 0) return false;
  if (q.onSaleOnly && !p.compareAtPrice) return false;
  if (q.minRating != null && p.rating < q.minRating) return false;

  if (q.search) {
    const needle = q.search.toLowerCase().trim();
    if (needle) {
      const haystack = [p.name, p.brand, p.category, p.subcategory, p.sku, ...p.tags]
        .join(" ")
        .toLowerCase();
      // Every whitespace-separated term must appear somewhere.
      if (!needle.split(/\s+/).every((term) => haystack.includes(term))) return false;
    }
  }
  return true;
}

const SORTERS: Record<SortKey, (a: Product, b: Product) => number> = {
  featured: (a, b) =>
    Number(b.featured) - Number(a.featured) || b.rating - a.rating || a.name.localeCompare(b.name),
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
  rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
  "name-asc": (a, b) => a.name.localeCompare(b.name),
  "stock-asc": (a, b) => a.stock - b.stock,
};

export async function listProducts(q: ProductQuery = {}): Promise<Paged<Product>> {
  const all = [...db().products.values()].filter((p) => matchesQuery(p, q));
  all.sort(SORTERS[q.sort ?? "featured"]);

  const perPage = Math.min(Math.max(q.perPage ?? 24, 1), 200);
  const pageCount = Math.max(1, Math.ceil(all.length / perPage));
  const page = Math.min(Math.max(q.page ?? 1, 1), pageCount);
  const start = (page - 1) * perPage;

  return {
    items: all.slice(start, start + perPage).map(clone),
    total: all.length,
    page,
    perPage,
    pageCount,
  };
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const found = [...db().products.values()].find((p) => p.slug === slug);
  return found ? structuredClone(found) : null;
}

export async function getProductById(id: string): Promise<Product | null> {
  const found = db().products.get(id);
  return found ? structuredClone(found) : null;
}

export async function getManyByIds(ids: string[]): Promise<Product[]> {
  return ids
    .map((id) => db().products.get(id))
    .filter((p): p is Product => Boolean(p))
    .map(clone);
}

export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const pool = [...db().products.values()].filter(
    (p) => p.id !== product.id && p.status === "active",
  );
  const scored = pool.map((p) => {
    let score = 0;
    if (p.category === product.category) score += 3;
    if (p.subcategory === product.subcategory) score += 3;
    if (p.brand === product.brand) score += 2;
    score += p.tags.filter((t) => product.tags.includes(t)).length;
    // Nudge toward a similar price point.
    score -= Math.abs(p.price - product.price) / 50000;
    return { p, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => structuredClone(s.p));
}

export async function getFeaturedProducts(limit = 8): Promise<Product[]> {
  const featured = [...db().products.values()]
    .filter((p) => p.status === "active" && p.featured)
    .sort((a, b) => b.rating - a.rating);
  return featured.slice(0, limit).map(clone);
}

export async function getNewArrivals(limit = 8): Promise<Product[]> {
  return [...db().products.values()]
    .filter((p) => p.status === "active")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit)
    .map(clone);
}

export async function getOnSale(limit = 8): Promise<Product[]> {
  return [...db().products.values()]
    .filter((p) => p.status === "active" && p.compareAtPrice)
    .sort((a, b) => (b.compareAtPrice! - b.price) / b.compareAtPrice! - (a.compareAtPrice! - a.price) / a.compareAtPrice!)
    .slice(0, limit)
    .map(clone);
}

/** Facet counts for the currently-filtered set, so the sidebar never lies. */
export async function getFacets(q: ProductQuery = {}) {
  const scoped = [...db().products.values()].filter((p) =>
    matchesQuery(p, { ...q, brands: undefined, tags: undefined, page: undefined }),
  );
  const count = (key: (p: Product) => string[] | string) => {
    const m = new Map<string, number>();
    for (const p of scoped) {
      const raw = key(p);
      for (const v of Array.isArray(raw) ? raw : [raw]) m.set(v, (m.get(v) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  };

  const prices = scoped.map((p) => p.price);
  return {
    brands: count((p) => p.brand),
    tags: count((p) => p.tags),
    subcategories: count((p) => p.subcategory),
    priceRange: {
      min: prices.length ? Math.min(...prices) : 0,
      max: prices.length ? Math.max(...prices) : 0,
    },
    total: scoped.length,
  };
}

export async function listCategories(): Promise<Category[]> {
  return CATEGORIES;
}

export async function getCategoryCounts(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const p of db().products.values()) {
    if (p.status !== "active") continue;
    counts[p.category] = (counts[p.category] ?? 0) + 1;
  }
  return counts;
}

/* ── Product writes ───────────────────────────────────────────────────────── */

let idCounter = 90000;
export function nextProductId(): string {
  idCounter += 1;
  return `prd_${idCounter}`;
}

/** Ensures a slug is unique, optionally ignoring the product that already owns it. */
export function uniqueSlug(desired: string, ignoreId?: string): string {
  const base = slugify(desired) || "product";
  let candidate = base;
  let n = 2;
  const taken = new Set(
    [...db().products.values()].filter((p) => p.id !== ignoreId).map((p) => p.slug),
  );
  while (taken.has(candidate)) candidate = `${base}-${n++}`;
  return candidate;
}

export async function upsertProduct(product: Product): Promise<Product> {
  db().products.set(product.id, structuredClone(product));
  return structuredClone(product);
}

export async function updateProduct(
  id: string,
  patch: Partial<Product>,
): Promise<Product | null> {
  const existing = db().products.get(id);
  if (!existing) return null;
  const next = { ...existing, ...patch, id };
  db().products.set(id, next);
  return structuredClone(next);
}

export async function deleteProduct(id: string): Promise<boolean> {
  return db().products.delete(id);
}

export async function deleteProducts(ids: string[]): Promise<number> {
  let n = 0;
  for (const id of ids) if (db().products.delete(id)) n += 1;
  return n;
}

export async function setProductsStatus(ids: string[], status: ProductStatus): Promise<number> {
  let n = 0;
  for (const id of ids) {
    const p = db().products.get(id);
    if (p) {
      db().products.set(id, { ...p, status });
      n += 1;
    }
  }
  return n;
}

export async function replaceAllProducts(products: Product[]): Promise<void> {
  const map = db().products;
  map.clear();
  for (const p of products) map.set(p.id, structuredClone(p));
}

export async function findProductBySku(sku: string): Promise<Product | null> {
  const found = [...db().products.values()].find(
    (p) => p.sku.toLowerCase() === sku.toLowerCase(),
  );
  return found ? structuredClone(found) : null;
}

export async function resetCatalog(): Promise<void> {
  globalForDb.__auroraDb = createDb();
}

export async function allProducts(): Promise<Product[]> {
  return [...db().products.values()].map(clone);
}

/* ── Orders ───────────────────────────────────────────────────────────────── */

export async function listOrders(opts: { status?: OrderStatus | "all"; search?: string } = {}) {
  let orders = [...db().orders.values()];
  if (opts.status && opts.status !== "all") orders = orders.filter((o) => o.status === opts.status);
  if (opts.search) {
    const n = opts.search.toLowerCase();
    orders = orders.filter(
      (o) =>
        o.number.toLowerCase().includes(n) ||
        o.customer.name.toLowerCase().includes(n) ||
        o.customer.email.toLowerCase().includes(n),
    );
  }
  orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return orders.map(clone);
}

export async function getOrder(id: string): Promise<Order | null> {
  const found =
    db().orders.get(id) ?? [...db().orders.values()].find((o) => o.number === id) ?? null;
  return found ? structuredClone(found) : null;
}

export async function createOrder(order: Order): Promise<Order> {
  db().orders.set(order.id, structuredClone(order));
  // Decrement stock so the storefront reflects the purchase.
  for (const line of order.lines) {
    const p = db().products.get(line.productId);
    if (p) db().products.set(p.id, { ...p, stock: Math.max(0, p.stock - line.quantity) });
  }
  return structuredClone(order);
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<Order | null> {
  const o = db().orders.get(id);
  if (!o) return null;
  const next = { ...o, status };
  db().orders.set(id, next);
  return structuredClone(next);
}

/* ── Analytics ────────────────────────────────────────────────────────────── */

export async function getDashboardStats() {
  const products = [...db().products.values()];
  const orders = [...db().orders.values()];
  const paid = orders.filter((o) => o.status !== "cancelled");

  const revenue = paid.reduce((sum, o) => sum + o.total, 0);
  const unitsSold = paid.reduce(
    (sum, o) => sum + o.lines.reduce((n, l) => n + l.quantity, 0),
    0,
  );

  // Revenue per day for the last 30 days, zero-filled so the chart has no gaps.
  const byDay = new Map<string, { revenue: number; orders: number }>();
  const today = new Date("2026-08-14T00:00:00Z");
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000).toISOString().slice(0, 10);
    byDay.set(d, { revenue: 0, orders: 0 });
  }
  for (const o of paid) {
    const key = o.createdAt.slice(0, 10);
    const bucket = byDay.get(key);
    if (bucket) {
      bucket.revenue += o.total;
      bucket.orders += 1;
    }
  }

  // Units and revenue per category across all orders.
  const productById = new Map(products.map((p) => [p.id, p]));
  const byCategory = new Map<string, number>();
  const unitsByProduct = new Map<string, number>();
  for (const o of paid) {
    for (const l of o.lines) {
      const p = productById.get(l.productId);
      const cat = p?.category ?? "other";
      byCategory.set(cat, (byCategory.get(cat) ?? 0) + l.price * l.quantity);
      unitsByProduct.set(l.productId, (unitsByProduct.get(l.productId) ?? 0) + l.quantity);
    }
  }

  const topProducts = [...unitsByProduct.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id, units]) => ({ product: productById.get(id) ?? null, units }))
    .filter((r): r is { product: Product; units: number } => Boolean(r.product));

  return {
    revenue,
    orderCount: paid.length,
    unitsSold,
    avgOrderValue: paid.length ? Math.round(revenue / paid.length) : 0,
    productCount: products.length,
    activeCount: products.filter((p) => p.status === "active").length,
    draftCount: products.filter((p) => p.status === "draft").length,
    outOfStock: products.filter((p) => p.stock === 0).length,
    lowStock: products.filter((p) => p.stock > 0 && p.stock < 10).length,
    inventoryValue: products.reduce((sum, p) => sum + p.price * p.stock, 0),
    series: [...byDay.entries()].map(([date, v]) => ({ date, ...v })),
    byCategory: [...byCategory.entries()]
      .map(([category, revenue]) => ({
        category: CATEGORIES.find((c) => c.slug === category)?.name ?? category,
        revenue,
      }))
      .sort((a, b) => b.revenue - a.revenue),
    topProducts,
    recentOrders: orders
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6)
      .map(clone),
  };
}
