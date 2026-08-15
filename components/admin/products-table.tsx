"use client";

import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Copy,
  Download,
  ExternalLink,
  Pencil,
  Search,
  Trash2,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { bulkDeleteProducts, bulkSetStatus } from "@/app/actions/admin";
import { Button, ButtonLink } from "@/components/ui/button";
import { Checkbox, Input, Select } from "@/components/ui/field";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import type { Product, ProductStatus } from "@/lib/types";
import { cn, formatNumber, formatPrice } from "@/lib/utils";

type SortField = "name" | "brand" | "category" | "price" | "stock" | "rating" | "status";
type SortDir = "asc" | "desc";

const PER_PAGE = 15;

const STATUS_TONE: Record<ProductStatus, "success" | "warn" | "neutral"> = {
  active: "success",
  draft: "warn",
  archived: "neutral",
};

export function ProductsTable({
  products,
  categories,
}: {
  products: Product[];
  categories: { slug: string; name: string }[];
}) {
  const router = useRouter();

  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState("all");
  const [status, setStatus] = React.useState<"all" | ProductStatus>("all");
  const [sort, setSort] = React.useState<{ field: SortField; dir: SortDir }>({
    field: "name",
    dir: "asc",
  });
  const [page, setPage] = React.useState(1);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [pending, startTransition] = React.useTransition();

  const filtered = React.useMemo(() => {
    const needle = search.trim().toLowerCase();
    const rows = products.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (status !== "all" && p.status !== status) return false;
      if (!needle) return true;
      return [p.name, p.brand, p.sku, p.subcategory, ...p.tags]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });

    const dir = sort.dir === "asc" ? 1 : -1;
    return rows.sort((a, b) => {
      switch (sort.field) {
        case "price":
          return (a.price - b.price) * dir;
        case "stock":
          return (a.stock - b.stock) * dir;
        case "rating":
          return (a.rating - b.rating) * dir;
        default:
          return String(a[sort.field]).localeCompare(String(b[sort.field])) * dir;
      }
    });
  }, [products, search, category, status, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);

  // Any filter change invalidates the page number and the selection.
  React.useEffect(() => {
    setPage(1);
    setSelected(new Set());
  }, [search, category, status]);

  const allVisibleSelected = visible.length > 0 && visible.every((p) => selected.has(p.id));

  function toggleSort(field: SortField) {
    setSort((s) =>
      s.field === field ? { field, dir: s.dir === "asc" ? "desc" : "asc" } : { field, dir: "asc" },
    );
  }

  function toggleAllVisible() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) visible.forEach((p) => next.delete(p.id));
      else visible.forEach((p) => next.add(p.id));
      return next;
    });
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function runBulk(action: "delete" | ProductStatus) {
    const ids = [...selected];
    if (!ids.length) return;

    if (action === "delete") {
      const ok = window.confirm(
        `Delete ${ids.length} product${ids.length === 1 ? "" : "s"}? This cannot be undone.`,
      );
      if (!ok) return;
    }

    startTransition(async () => {
      try {
        if (action === "delete") {
          const { deleted } = await bulkDeleteProducts(ids);
          toast.success(`Deleted ${deleted} product${deleted === 1 ? "" : "s"}`);
        } else {
          const { updated } = await bulkSetStatus(ids, action);
          toast.success(`Set ${updated} product${updated === 1 ? "" : "s"} to ${action}`);
        }
        setSelected(new Set());
        router.refresh();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Something went wrong");
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="text-ink-3 pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, SKU, brand or tag…"
            aria-label="Search products"
            className="pl-9"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="text-ink-3 hover:text-ink absolute top-1/2 right-3 -translate-y-1/2"
              aria-label="Clear search"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <Select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
          className="w-auto min-w-40"
        >
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </Select>

        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value as typeof status)}
          aria-label="Filter by status"
          className="w-auto min-w-32"
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </Select>

        <a
          href="/api/admin/export"
          className="border-line-strong hover:bg-surface-2 inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors"
          download
        >
          <Download className="size-4" /> Export
        </a>
      </div>

      {selected.size > 0 && (
        <Card className="bg-accent-soft border-accent/30 flex flex-wrap items-center gap-3 p-3">
          <p className="text-accent-ink text-sm font-medium">
            {selected.size} selected
          </p>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" disabled={pending} onClick={() => runBulk("active")}>
              Publish
            </Button>
            <Button size="sm" variant="secondary" disabled={pending} onClick={() => runBulk("draft")}>
              Move to draft
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={pending}
              onClick={() => runBulk("archived")}
            >
              Archive
            </Button>
            <Button size="sm" variant="danger" disabled={pending} onClick={() => runBulk("delete")}>
              <Trash2 className="size-3.5" /> Delete
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
              Clear
            </Button>
          </div>
        </Card>
      )}

      <Card className="overflow-hidden p-0">
        {visible.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No products match"
              description="Try a different search term, or clear the category and status filters."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setCategory("all");
                    setStatus("all");
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          </div>
        ) : (
          <div className="scroll-slim overflow-x-auto">
            <table className="w-full min-w-4xl border-collapse text-sm">
              <thead>
                <tr className="border-line bg-surface-2 border-b text-left">
                  <th className="w-10 px-4 py-2.5">
                    <Checkbox
                      checked={allVisibleSelected}
                      onChange={toggleAllVisible}
                      aria-label="Select all products on this page"
                    />
                  </th>
                  <th className="px-2 py-2.5 font-medium">
                    <SortButton
                      label="Product"
                      field="name"
                      sort={sort}
                      onSort={toggleSort}
                    />
                  </th>
                  <th className="px-3 py-2.5 font-medium">
                    <SortButton label="Category" field="category" sort={sort} onSort={toggleSort} />
                  </th>
                  <th className="px-3 py-2.5 text-right font-medium">
                    <SortButton label="Price" field="price" sort={sort} onSort={toggleSort} align="right" />
                  </th>
                  <th className="px-3 py-2.5 text-right font-medium">
                    <SortButton label="Stock" field="stock" sort={sort} onSort={toggleSort} align="right" />
                  </th>
                  <th className="px-3 py-2.5 font-medium">
                    <SortButton label="Status" field="status" sort={sort} onSort={toggleSort} />
                  </th>
                  <th className="w-24 px-4 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {visible.map((product) => (
                  <tr
                    key={product.id}
                    className={cn(
                      "hover:bg-surface-2 transition-colors",
                      selected.has(product.id) && "bg-accent-soft/40",
                    )}
                  >
                    <td className="px-4 py-2.5">
                      <Checkbox
                        checked={selected.has(product.id)}
                        onChange={() => toggleOne(product.id)}
                        aria-label={`Select ${product.name}`}
                      />
                    </td>
                    <td className="px-2 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="bg-surface-2 border-line relative size-9 shrink-0 overflow-hidden rounded-lg border">
                          <Image
                            src={product.images[0]}
                            alt=""
                            fill
                            sizes="36px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/admin/products/${product.id}`}
                            className="hover:text-accent block max-w-56 truncate font-medium"
                          >
                            {product.name}
                          </Link>
                          <p className="text-ink-3 truncate text-xs">
                            {product.brand} · {product.sku}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="text-ink-2 px-3 py-2.5">
                      <span className="capitalize">{product.category}</span>
                      <span className="text-ink-3 block text-xs">{product.subcategory}</span>
                    </td>
                    <td className="tabular px-3 py-2.5 text-right">
                      <span className="font-medium">{formatPrice(product.price)}</span>
                      {product.compareAtPrice && (
                        <span className="text-ink-3 block text-xs line-through">
                          {formatPrice(product.compareAtPrice)}
                        </span>
                      )}
                    </td>
                    <td className="tabular px-3 py-2.5 text-right">
                      <span
                        className={cn(
                          "font-medium",
                          product.stock === 0 && "text-sale",
                          product.stock > 0 && product.stock < 10 && "text-warn",
                        )}
                      >
                        {formatNumber(product.stock)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge tone={STATUS_TONE[product.status]} className="capitalize">
                        {product.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-0.5">
                        <Link
                          href={`/products/${product.slug}`}
                          target="_blank"
                          className="text-ink-3 hover:text-ink hover:bg-surface-2 rounded-md p-1.5 transition-colors"
                          aria-label={`View ${product.name} on the store`}
                        >
                          <ExternalLink className="size-3.5" />
                        </Link>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(product.sku);
                            toast.success(`Copied SKU ${product.sku}`);
                          }}
                          className="text-ink-3 hover:text-ink hover:bg-surface-2 rounded-md p-1.5 transition-colors"
                          aria-label={`Copy SKU for ${product.name}`}
                        >
                          <Copy className="size-3.5" />
                        </button>
                        <Link
                          href={`/admin/products/${product.id}`}
                          className="text-ink-3 hover:text-accent hover:bg-surface-2 rounded-md p-1.5 transition-colors"
                          aria-label={`Edit ${product.name}`}
                        >
                          <Pencil className="size-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > 0 && (
          <div className="border-line flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
            <p className="text-ink-3 text-xs">
              Showing{" "}
              <span className="tabular text-ink-2 font-medium">
                {(currentPage - 1) * PER_PAGE + 1}–
                {Math.min(currentPage * PER_PAGE, filtered.length)}
              </span>{" "}
              of <span className="tabular text-ink-2 font-medium">{formatNumber(filtered.length)}</span>
            </p>
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="outline"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span className="tabular text-ink-2 px-2 text-xs">
                {currentPage} / {pageCount}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={currentPage >= pageCount}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

function SortButton({
  label,
  field,
  sort,
  onSort,
  align = "left",
}: {
  label: string;
  field: SortField;
  sort: { field: SortField; dir: SortDir };
  onSort: (field: SortField) => void;
  align?: "left" | "right";
}) {
  const active = sort.field === field;
  const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;

  return (
    <button
      onClick={() => onSort(field)}
      className={cn(
        "hover:text-ink inline-flex items-center gap-1 transition-colors",
        active ? "text-ink" : "text-ink-2",
        align === "right" && "flex-row-reverse",
      )}
    >
      {label}
      <Icon className={cn("size-3", active ? "opacity-100" : "opacity-40")} />
    </button>
  );
}
