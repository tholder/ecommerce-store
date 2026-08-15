"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  clearSessionCookie,
  getAdminPassword,
  isAuthorised,
  setSessionCookie,
} from "@/lib/auth";
import { mapHeaders, parseCsvText, rowToProduct, validateRows } from "@/lib/csv";
import { slugify } from "@/lib/data/catalog";
import {
  deleteProducts,
  findProductBySku,
  getProductById,
  nextProductId,
  resetCatalog,
  setProductsStatus,
  updateOrderStatus,
  uniqueSlug,
  upsertProduct,
} from "@/lib/store";
import type { ImportIssue, OrderStatus, Product, ProductStatus } from "@/lib/types";

/** Every mutating action re-checks the session — the layout guard is not enough. */
async function assertAdmin(): Promise<void> {
  if (!(await isAuthorised())) {
    throw new Error("Not authorised. Please sign in again.");
  }
}

/* ── Auth ─────────────────────────────────────────────────────────────────── */

export async function login(
  _prev: { error?: string } | undefined,
  formData: FormData,
): Promise<{ error?: string }> {
  const password = String(formData.get("password") ?? "");
  const redirectTo = String(formData.get("redirectTo") ?? "/admin");

  // Constant-ish delay to blunt trivial password guessing.
  await new Promise((r) => setTimeout(r, 350));

  if (password !== getAdminPassword()) {
    return { error: "Incorrect password. Try again." };
  }

  await setSessionCookie();
  redirect(redirectTo.startsWith("/admin") ? redirectTo : "/admin");
}

export async function logout(): Promise<void> {
  await clearSessionCookie();
  redirect("/admin/login");
}

/* ── Products ─────────────────────────────────────────────────────────────── */

const ProductFormSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(200),
  slug: z.string().trim().max(200).optional(),
  brand: z.string().trim().min(1, "Brand is required").max(80),
  category: z.string().trim().min(1, "Category is required").max(80),
  subcategory: z.string().trim().max(80).optional(),
  tagline: z.string().trim().max(300).optional(),
  description: z.string().trim().max(8000).optional(),
  sku: z.string().trim().max(64).optional(),
  // Prices arrive from the form in pounds; we store pence.
  price: z.coerce.number().min(0, "Price cannot be negative").max(1_000_000),
  compareAtPrice: z.union([z.coerce.number().min(0).max(1_000_000), z.literal("")]).optional(),
  stock: z.coerce.number().int().min(0).max(1_000_000),
  rating: z.coerce.number().min(0).max(5),
  reviewCount: z.coerce.number().int().min(0).max(10_000_000),
  status: z.enum(["active", "draft", "archived"]),
  featured: z.coerce.boolean().optional(),
  images: z.string().trim().max(4000).optional(),
  tags: z.string().trim().max(1000).optional(),
  colors: z.string().trim().max(1000).optional(),
  sizes: z.string().trim().max(1000).optional(),
});

export type ProductFormState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
};

function splitList(value: string | undefined): string[] {
  return (value ?? "")
    .split(/[\n,|]/)
    .map((v) => v.trim())
    .filter(Boolean);
}

export async function saveProduct(
  _prev: ProductFormState | undefined,
  formData: FormData,
): Promise<ProductFormState> {
  await assertAdmin();

  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = ProductFormSchema.safeParse({
    ...raw,
    featured: raw.featured === "on" || raw.featured === "true",
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0] ?? "form")] ??= issue.message;
    }
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }

  const data = parsed.data;
  const existing = data.id ? await getProductById(data.id) : null;
  const id = existing?.id ?? nextProductId();
  const slug = uniqueSlug(data.slug || `${data.brand}-${data.name}`, id);
  const images = splitList(data.images).filter((u) => /^https?:\/\//i.test(u));

  const compareAt =
    data.compareAtPrice === "" || data.compareAtPrice == null
      ? null
      : Math.round(Number(data.compareAtPrice) * 100);

  const product: Product = {
    id,
    slug,
    name: data.name,
    tagline: data.tagline || `${data.subcategory ?? "New"} · ${data.brand}`,
    description: data.description || `${data.name} by ${data.brand}.`,
    category: slugify(data.category),
    subcategory: data.subcategory || "General",
    brand: data.brand,
    price: Math.round(data.price * 100),
    compareAtPrice: compareAt,
    sku: data.sku || `AUR-${id.replace(/\D/g, "")}`,
    stock: data.stock,
    rating: data.rating,
    reviewCount: data.reviewCount,
    tags: splitList(data.tags).map((t) => slugify(t)),
    colors: splitList(data.colors),
    sizes: splitList(data.sizes),
    images: images.length
      ? images
      : [
          `https://picsum.photos/seed/${slug}/900/1125`,
          `https://picsum.photos/seed/${slug}-2/900/1125`,
        ],
    featured: Boolean(data.featured),
    status: data.status as ProductStatus,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };

  await upsertProduct(product);

  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath(`/products/${slug}`);
  redirect(`/admin/products?saved=${encodeURIComponent(product.name)}`);
}

export async function bulkDeleteProducts(ids: string[]): Promise<{ deleted: number }> {
  await assertAdmin();
  const deleted = await deleteProducts(ids);
  revalidatePath("/admin/products");
  revalidatePath("/products");
  return { deleted };
}

export async function bulkSetStatus(
  ids: string[],
  status: ProductStatus,
): Promise<{ updated: number }> {
  await assertAdmin();
  const updated = await setProductsStatus(ids, status);
  revalidatePath("/admin/products");
  revalidatePath("/products");
  return { updated };
}

export async function resetDemoCatalog(): Promise<void> {
  await assertAdmin();
  await resetCatalog();
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath("/products");
}

/* ── Orders ───────────────────────────────────────────────────────────────── */

export async function setOrderStatus(id: string, status: OrderStatus): Promise<void> {
  await assertAdmin();
  await updateOrderStatus(id, status);
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
}

/* ── CSV import ───────────────────────────────────────────────────────────── */

export interface ImportSummary {
  created: number;
  updated: number;
  skipped: number;
  issues: ImportIssue[];
  headerMapping: Record<string, string>;
  unmappedHeaders: string[];
  /** First few products as they would be written — shown in the dry-run table. */
  preview: Product[];
  totalRows: number;
}

/**
 * Parses and validates a CSV, and (unless `dryRun`) writes the products.
 *
 * The dry run and the commit share exactly one code path, so what the preview
 * shows is what actually gets written — no drift between the two.
 */
export async function importProductsCsv(
  csvText: string,
  options: { dryRun: boolean; matchBy: "sku" | "slug" },
): Promise<ImportSummary> {
  await assertAdmin();

  const { records, headers, errors } = parseCsvText(csvText);
  const { mapping, unmapped } = mapHeaders(headers);

  const issues: ImportIssue[] = errors.map((message) => ({
    row: 0,
    field: "file",
    message,
    severity: "warning" as const,
  }));

  for (const required of ["name", "price"] as const) {
    if (!mapping[required]) {
      issues.push({
        row: 1,
        field: required,
        message: `No column found for "${required}". Rename a column or add one.`,
        severity: "error",
      });
    }
  }

  if (issues.some((i) => i.severity === "error")) {
    return {
      created: 0,
      updated: 0,
      skipped: records.length,
      issues,
      headerMapping: mapping,
      unmappedHeaders: unmapped,
      preview: [],
      totalRows: records.length,
    };
  }

  const outcomes = validateRows(records, mapping);
  let created = 0;
  let updated = 0;
  let skipped = 0;
  const preview: Product[] = [];

  for (const outcome of outcomes) {
    issues.push(...outcome.issues);
    if (!outcome.ok || !outcome.parsed) {
      skipped += 1;
      continue;
    }

    const row = outcome.parsed;
    // Match against what's already in the catalogue so re-imports update
    // rather than duplicate.
    let existing: Product | null = null;
    if (options.matchBy === "sku" && row.sku) {
      existing = await findProductBySku(row.sku);
    } else if (options.matchBy === "slug") {
      const desired = slugify(row.slug || `${row.brand ?? "aurora"}-${row.name}`);
      const { getProductBySlug } = await import("@/lib/store");
      existing = await getProductBySlug(desired);
    }

    const product = rowToProduct(row, existing, {
      newId: nextProductId,
      uniqueSlug,
    });

    if (existing) updated += 1;
    else created += 1;

    if (preview.length < 12) preview.push(product);
    if (!options.dryRun) await upsertProduct(product);
  }

  if (!options.dryRun) {
    revalidatePath("/admin/products");
    revalidatePath("/admin");
    revalidatePath("/products");
  }

  return {
    created,
    updated,
    skipped,
    issues: issues.slice(0, 200),
    headerMapping: mapping,
    unmappedHeaders: unmapped,
    preview,
    totalRows: outcomes.length,
  };
}
