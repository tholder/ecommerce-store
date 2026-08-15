import Papa from "papaparse";
import { z } from "zod";

import { slugify } from "@/lib/data/catalog";
import type { ImportIssue, Product, ProductStatus } from "@/lib/types";
import { parsePriceToMinor } from "@/lib/utils";

/**
 * CSV import. Designed to accept the messy exports people actually have:
 * different header names, currency symbols in price columns, "Yes"/"TRUE"
 * booleans, pipe- or comma-separated lists, and blank rows in the middle.
 */

/** Canonical field → header spellings we accept (lower-cased, non-alphanumerics stripped). */
const HEADER_ALIASES: Record<string, string[]> = {
  sku: ["sku", "skucode", "itemnumber", "partnumber", "code", "variantsku"],
  name: ["name", "title", "productname", "producttitle", "product"],
  description: ["description", "body", "bodyhtml", "details", "longdescription"],
  tagline: ["tagline", "subtitle", "shortdescription", "summary"],
  price: ["price", "sellingprice", "unitprice", "variantprice", "amount"],
  compareAtPrice: [
    "compareatprice", "compareat", "rrp", "wasprice", "listprice", "msrp", "originalprice",
  ],
  category: ["category", "producttype", "type", "department", "collection"],
  subcategory: ["subcategory", "subtype", "productsubtype", "group"],
  brand: ["brand", "vendor", "manufacturer", "supplier", "make"],
  stock: ["stock", "quantity", "qty", "inventory", "inventoryquantity", "stocklevel", "onhand"],
  images: ["images", "image", "imageurl", "imagesrc", "photo", "picture", "imageurls"],
  tags: ["tags", "labels", "keywords"],
  colors: ["colors", "colours", "color", "colour", "option1value"],
  sizes: ["sizes", "size", "option2value"],
  status: ["status", "published", "active", "state", "visibility"],
  featured: ["featured", "isfeatured", "highlight", "promoted"],
  rating: ["rating", "stars", "averagerating", "score"],
  reviewCount: ["reviewcount", "reviews", "numreviews", "ratingcount"],
  slug: ["slug", "handle", "urlkey", "permalink"],
};

function normaliseHeader(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Maps the CSV's actual headers onto our canonical field names. */
export function mapHeaders(headers: string[]): {
  mapping: Record<string, string>;
  unmapped: string[];
} {
  const mapping: Record<string, string> = {};
  const unmapped: string[] = [];

  for (const header of headers) {
    const key = normaliseHeader(header);
    const field = Object.entries(HEADER_ALIASES).find(([, aliases]) => aliases.includes(key))?.[0];
    if (field && !(field in mapping)) mapping[field] = header;
    else unmapped.push(header);
  }
  return { mapping, unmapped };
}

export const REQUIRED_FIELDS = ["name", "price"] as const;

function splitList(value: string): string[] {
  return value
    .split(/[|;,]/)
    .map((v) => v.trim())
    .filter(Boolean);
}

function parseBoolean(value: string): boolean {
  return ["true", "yes", "y", "1", "active", "published", "on"].includes(
    value.trim().toLowerCase(),
  );
}

function parseStatus(value: string): ProductStatus {
  const v = value.trim().toLowerCase();
  if (["draft", "unpublished", "hidden", "false", "no", "0"].includes(v)) return "draft";
  if (["archived", "archive", "deleted", "discontinued"].includes(v)) return "archived";
  return "active";
}

/** A single parsed CSV row, before it becomes a Product. */
const RowSchema = z.object({
  name: z.string().min(1, "Product name is required").max(200),
  price: z.number().int().nonnegative(),
  sku: z.string().max(64).optional(),
  slug: z.string().max(200).optional(),
  description: z.string().max(8000).optional(),
  tagline: z.string().max(300).optional(),
  compareAtPrice: z.number().int().nonnegative().nullable().optional(),
  category: z.string().max(80).optional(),
  subcategory: z.string().max(80).optional(),
  brand: z.string().max(80).optional(),
  stock: z.number().int().nonnegative().optional(),
  images: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  colors: z.array(z.string()).optional(),
  sizes: z.array(z.string()).optional(),
  status: z.enum(["active", "draft", "archived"]).optional(),
  featured: z.boolean().optional(),
  rating: z.number().min(0).max(5).optional(),
  reviewCount: z.number().int().nonnegative().optional(),
});

export type ParsedRow = z.infer<typeof RowSchema>;

export interface RowOutcome {
  /** 1-based row number as it appears in the spreadsheet (header = row 1). */
  row: number;
  ok: boolean;
  parsed?: ParsedRow;
  issues: ImportIssue[];
}

/**
 * Turns raw CSV records into validated rows. Pure and synchronous so the same
 * code runs in the browser preview and on the server commit.
 */
export function validateRows(
  records: Record<string, string>[],
  mapping: Record<string, string>,
): RowOutcome[] {
  const outcomes: RowOutcome[] = [];
  const seenSkus = new Map<string, number>();

  records.forEach((record, index) => {
    const rowNumber = index + 2; // +1 for zero-index, +1 for the header row
    const issues: ImportIssue[] = [];
    const get = (field: string): string => {
      const header = mapping[field];
      if (!header) return "";
      return (record[header] ?? "").toString().trim();
    };

    // Skip rows that are entirely blank rather than reporting ten errors for them.
    const hasAnyValue = Object.values(record).some((v) => (v ?? "").toString().trim() !== "");
    if (!hasAnyValue) return;

    const rawPrice = get("price");
    const price = rawPrice ? parsePriceToMinor(rawPrice) : null;
    if (rawPrice && price === null) {
      issues.push({
        row: rowNumber,
        field: "price",
        message: `Could not read "${rawPrice}" as a price`,
        severity: "error",
      });
    }

    const rawCompare = get("compareAtPrice");
    const compareAtPrice = rawCompare ? parsePriceToMinor(rawCompare) : null;
    if (rawCompare && compareAtPrice === null) {
      issues.push({
        row: rowNumber,
        field: "compareAtPrice",
        message: `Ignoring unreadable compare-at price "${rawCompare}"`,
        severity: "warning",
      });
    }
    if (price !== null && compareAtPrice !== null && compareAtPrice <= price) {
      issues.push({
        row: rowNumber,
        field: "compareAtPrice",
        message: "Compare-at price is not above the price — it will not show as a discount",
        severity: "warning",
      });
    }

    const rawStock = get("stock");
    const stock = rawStock ? Number(rawStock.replace(/[^0-9-]/g, "")) : undefined;
    if (rawStock && (stock === undefined || !Number.isFinite(stock))) {
      issues.push({
        row: rowNumber,
        field: "stock",
        message: `Could not read "${rawStock}" as a stock level`,
        severity: "warning",
      });
    }

    const rawRating = get("rating");
    const rating = rawRating ? Number(rawRating) : undefined;

    const sku = get("sku") || undefined;
    if (sku) {
      const firstSeen = seenSkus.get(sku.toLowerCase());
      if (firstSeen) {
        issues.push({
          row: rowNumber,
          field: "sku",
          message: `Duplicate SKU "${sku}" — also on row ${firstSeen}. Later row wins.`,
          severity: "warning",
        });
      } else {
        seenSkus.set(sku.toLowerCase(), rowNumber);
      }
    }

    const candidate = {
      name: get("name"),
      price: price ?? undefined,
      sku,
      slug: get("slug") || undefined,
      description: get("description") || undefined,
      tagline: get("tagline") || undefined,
      compareAtPrice,
      category: get("category") || undefined,
      subcategory: get("subcategory") || undefined,
      brand: get("brand") || undefined,
      stock: Number.isFinite(stock) ? stock : undefined,
      images: get("images") ? splitList(get("images")) : undefined,
      tags: get("tags") ? splitList(get("tags")).map((t) => slugify(t)) : undefined,
      colors: get("colors") ? splitList(get("colors")) : undefined,
      sizes: get("sizes") ? splitList(get("sizes")) : undefined,
      status: get("status") ? parseStatus(get("status")) : undefined,
      featured: get("featured") ? parseBoolean(get("featured")) : undefined,
      rating: Number.isFinite(rating) ? rating : undefined,
      reviewCount: get("reviewCount") ? Number(get("reviewCount").replace(/\D/g, "")) : undefined,
    };

    const result = RowSchema.safeParse(candidate);
    if (!result.success) {
      // We already explained some failures in plain English above (e.g. an
      // unreadable price). Don't also surface Zod's "expected number, received
      // undefined" for the same field — one clear message per problem.
      const alreadyReported = new Set(
        issues.filter((i) => i.severity === "error").map((i) => i.field),
      );
      for (const issue of result.error.issues) {
        const field = String(issue.path[0] ?? "row");
        if (alreadyReported.has(field)) continue;
        issues.push({ row: rowNumber, field, message: issue.message, severity: "error" });
      }
      outcomes.push({ row: rowNumber, ok: false, issues });
      return;
    }

    outcomes.push({ row: rowNumber, ok: true, parsed: result.data, issues });
  });

  return outcomes;
}

/** Builds the Product that a validated row should produce. */
export function rowToProduct(
  row: ParsedRow,
  existing: Product | null,
  ids: { newId: () => string; uniqueSlug: (desired: string, ignoreId?: string) => string },
): Product {
  const category = row.category ? slugify(row.category) : (existing?.category ?? "accessories");
  const brand = row.brand ?? existing?.brand ?? "Aurora";
  const name = row.name;

  const base: Product = existing
    ? { ...existing }
    : {
        id: ids.newId(),
        slug: "",
        name,
        tagline: "",
        description: "",
        category,
        subcategory: "General",
        brand,
        price: row.price,
        compareAtPrice: null,
        sku: "",
        stock: 0,
        rating: 4.5,
        reviewCount: 0,
        tags: [],
        images: [],
        colors: [],
        sizes: [],
        featured: false,
        status: "active",
        createdAt: new Date().toISOString(),
      };

  const slugSource = row.slug || (existing ? existing.slug : `${brand}-${name}`);
  const slug =
    existing && !row.slug ? existing.slug : ids.uniqueSlug(slugSource, existing?.id);

  const images =
    row.images?.filter((u) => /^https?:\/\//i.test(u)) ??
    (existing?.images.length ? existing.images : []);

  return {
    ...base,
    name,
    slug,
    category,
    brand,
    price: row.price,
    compareAtPrice: row.compareAtPrice ?? existing?.compareAtPrice ?? null,
    subcategory: row.subcategory ?? existing?.subcategory ?? "General",
    description: row.description ?? existing?.description ?? `${name} by ${brand}.`,
    tagline: row.tagline ?? existing?.tagline ?? `${row.subcategory ?? "New"} · ${brand}`,
    sku: row.sku ?? existing?.sku ?? `IMP-${slug.slice(0, 12).toUpperCase()}`,
    stock: row.stock ?? existing?.stock ?? 0,
    tags: row.tags ?? existing?.tags ?? [],
    colors: row.colors ?? existing?.colors ?? [],
    sizes: row.sizes ?? existing?.sizes ?? [],
    status: row.status ?? existing?.status ?? "active",
    featured: row.featured ?? existing?.featured ?? false,
    rating: row.rating ?? existing?.rating ?? 4.5,
    reviewCount: row.reviewCount ?? existing?.reviewCount ?? 0,
    // Products with no image get a deterministic placeholder so the grid never breaks.
    images: images.length
      ? images
      : [
          `https://picsum.photos/seed/${slug}/900/1125`,
          `https://picsum.photos/seed/${slug}-2/900/1125`,
        ],
  };
}

/** Browser-side parse of a File into records + headers. */
export function parseCsvFile(
  file: File,
): Promise<{ records: Record<string, string>[]; headers: string[]; errors: string[] }> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h) => h.trim(),
      complete: (results) => {
        resolve({
          records: results.data,
          headers: (results.meta.fields ?? []).map((f) => f.trim()),
          // Papa reports per-row parse problems; surface the first few.
          errors: results.errors.slice(0, 5).map((e) => `Row ${(e.row ?? 0) + 2}: ${e.message}`),
        });
      },
      error: (error) => reject(error),
    });
  });
}

/** Server-side parse of raw CSV text. */
export function parseCsvText(text: string): {
  records: Record<string, string>[];
  headers: string[];
  errors: string[];
} {
  const results = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });
  return {
    records: results.data,
    headers: (results.meta.fields ?? []).map((f) => f.trim()),
    errors: results.errors.slice(0, 5).map((e) => `Row ${(e.row ?? 0) + 2}: ${e.message}`),
  };
}

export const CSV_TEMPLATE = [
  "sku,name,description,price,compare_at_price,category,subcategory,brand,stock,images,tags,colors,sizes,status,featured",
  `AUR-0001,Alpine Merino Crew,"A midweight crew in Italian merino. Warm without the bulk.",89.00,120.00,apparel,Knitwear,Northgate,42,https://picsum.photos/seed/demo-crew/900/1125|https://picsum.photos/seed/demo-crew-2/900/1125,new-in|bestseller,Charcoal|Bone,S|M|L|XL,active,true`,
  `AUR-0002,Harbour Canvas Tote,"18oz waxed canvas, leather handles, one internal pocket.",64.95,,accessories,Bags,Tanner Row,128,https://picsum.photos/seed/demo-tote/900/1125,gift,Olive|Sand,,active,false`,
  `AUR-0003,Field Notes Trio,"Three pocket notebooks, dot grid, 48 pages each.",12.50,15.00,stationery,Notebooks,Foolscap,0,,staff-pick,,,draft,false`,
].join("\n");

/** Serialises products back out to CSV for the admin export button. */
export function productsToCsv(products: Product[]): string {
  return Papa.unparse(
    products.map((p) => ({
      sku: p.sku,
      name: p.name,
      description: p.description,
      price: (p.price / 100).toFixed(2),
      compare_at_price: p.compareAtPrice ? (p.compareAtPrice / 100).toFixed(2) : "",
      category: p.category,
      subcategory: p.subcategory,
      brand: p.brand,
      stock: p.stock,
      images: p.images.join("|"),
      tags: p.tags.join("|"),
      colors: p.colors.join("|"),
      sizes: p.sizes.join("|"),
      status: p.status,
      featured: p.featured ? "true" : "false",
      rating: p.rating,
      review_count: p.reviewCount,
      slug: p.slug,
    })),
  );
}
