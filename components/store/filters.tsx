"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/field";
import { Badge } from "@/components/ui/primitives";
import { SORT_LABELS } from "@/lib/search-params";
import { cn, formatPrice } from "@/lib/utils";

export interface Facets {
  brands: [string, number][];
  tags: [string, number][];
  subcategories: [string, number][];
  priceRange: { min: number; max: number };
  total: number;
}

/** Shared URL-param helpers — all filter state lives in the query string. */
function useFilterParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const commit = React.useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(searchParams.toString());
      mutate(params);
      // Any filter change invalidates the current page number.
      params.delete("page");
      const qs = params.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname, searchParams],
  );

  const values = React.useCallback(
    (key: string) => searchParams.getAll(key).flatMap((v) => v.split(",")).filter(Boolean),
    [searchParams],
  );

  const toggle = React.useCallback(
    (key: string, value: string) => {
      commit((params) => {
        const current = params.getAll(key).flatMap((v) => v.split(",")).filter(Boolean);
        const next = current.includes(value)
          ? current.filter((v) => v !== value)
          : [...current, value];
        params.delete(key);
        if (next.length) params.set(key, next.join(","));
      });
    },
    [commit],
  );

  const set = React.useCallback(
    (key: string, value: string | null) => {
      commit((params) => {
        if (value === null || value === "") params.delete(key);
        else params.set(key, value);
      });
    },
    [commit],
  );

  return { searchParams, values, toggle, set, commit, pathname, router };
}

export function FilterSidebar({ facets, className }: { facets: Facets; className?: string }) {
  const { values, toggle, set, searchParams } = useFilterParams();
  const selectedBrands = values("brand");
  const selectedTags = values("tag");
  const selectedSub = searchParams.get("sub");

  return (
    <div className={cn("space-y-7", className)}>
      {facets.subcategories.length > 1 && (
        <FilterGroup title="Type">
          <div className="flex flex-wrap gap-1.5">
            {facets.subcategories.map(([sub, count]) => (
              <button
                key={sub}
                onClick={() => set("sub", selectedSub === sub ? null : sub)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs transition-colors",
                  selectedSub === sub
                    ? "border-accent bg-accent-soft text-accent-ink font-medium"
                    : "border-line text-ink-2 hover:border-line-strong hover:text-ink",
                )}
              >
                {sub} <span className="tabular opacity-55">{count}</span>
              </button>
            ))}
          </div>
        </FilterGroup>
      )}

      <FilterGroup title="Price">
        <PriceFilter range={facets.priceRange} />
      </FilterGroup>

      {facets.brands.length > 1 && (
        <FilterGroup title="Brand" collapsibleAfter={6}>
          {facets.brands.map(([brand, count]) => (
            <Checkbox
              key={brand}
              checked={selectedBrands.includes(brand)}
              onChange={() => toggle("brand", brand)}
              label={
                <span className="flex w-full items-center justify-between gap-2">
                  <span>{brand}</span>
                  <span className="text-ink-3 tabular text-xs">{count}</span>
                </span>
              }
            />
          ))}
        </FilterGroup>
      )}

      {facets.tags.length > 0 && (
        <FilterGroup title="Tags" collapsibleAfter={6}>
          {facets.tags.map(([tag, count]) => (
            <Checkbox
              key={tag}
              checked={selectedTags.includes(tag)}
              onChange={() => toggle("tag", tag)}
              label={
                <span className="flex w-full items-center justify-between gap-2">
                  <span className="capitalize">{tag.replace(/-/g, " ")}</span>
                  <span className="text-ink-3 tabular text-xs">{count}</span>
                </span>
              }
            />
          ))}
        </FilterGroup>
      )}

      <FilterGroup title="Rating">
        <div className="flex flex-wrap gap-1.5">
          {[4.5, 4, 3.5].map((r) => (
            <button
              key={r}
              onClick={() => set("rating", searchParams.get("rating") === String(r) ? null : String(r))}
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs transition-colors",
                searchParams.get("rating") === String(r)
                  ? "border-accent bg-accent-soft text-accent-ink font-medium"
                  : "border-line text-ink-2 hover:border-line-strong hover:text-ink",
              )}
            >
              {r}★ & up
            </button>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Availability">
        <Checkbox
          checked={searchParams.get("stock") === "1"}
          onChange={(e) => set("stock", e.target.checked ? "1" : null)}
          label="In stock only"
        />
        <Checkbox
          checked={searchParams.get("sale") === "1"}
          onChange={(e) => set("sale", e.target.checked ? "1" : null)}
          label="On sale"
        />
      </FilterGroup>
    </div>
  );
}

function FilterGroup({
  title,
  children,
  collapsibleAfter,
}: {
  title: string;
  children: React.ReactNode;
  collapsibleAfter?: number;
}) {
  const [expanded, setExpanded] = React.useState(false);
  const items = React.Children.toArray(children);
  const shouldCollapse = collapsibleAfter != null && items.length > collapsibleAfter;
  const visible = shouldCollapse && !expanded ? items.slice(0, collapsibleAfter) : items;

  return (
    <div>
      <p className="mb-3 text-[0.6875rem] font-semibold tracking-[0.1em] uppercase">{title}</p>
      <div className="space-y-2">{visible}</div>
      {shouldCollapse && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="text-accent mt-2.5 text-xs font-medium underline underline-offset-2"
        >
          {expanded ? "Show less" : `Show ${items.length - collapsibleAfter} more`}
        </button>
      )}
    </div>
  );
}

function PriceFilter({ range }: { range: { min: number; max: number } }) {
  const { searchParams, commit } = useFilterParams();
  const floor = Math.floor(range.min / 100);
  const ceil = Math.ceil(range.max / 100);

  const [min, setMin] = React.useState(searchParams.get("min") ?? "");
  const [max, setMax] = React.useState(searchParams.get("max") ?? "");

  // Keep the inputs in step with the URL (e.g. after "Clear all").
  React.useEffect(() => {
    setMin(searchParams.get("min") ?? "");
    setMax(searchParams.get("max") ?? "");
  }, [searchParams]);

  function apply(e: React.FormEvent) {
    e.preventDefault();
    commit((params) => {
      if (min.trim()) params.set("min", min.trim());
      else params.delete("min");
      if (max.trim()) params.set("max", max.trim());
      else params.delete("max");
    });
  }

  return (
    <form onSubmit={apply} className="space-y-2.5">
      <div className="flex items-center gap-2">
        <NumberBox value={min} onChange={setMin} placeholder={String(floor)} label="Minimum price" />
        <span className="text-ink-3 text-xs">to</span>
        <NumberBox value={max} onChange={setMax} placeholder={String(ceil)} label="Maximum price" />
      </div>
      <div className="flex items-center justify-between">
        <p className="text-ink-3 text-[0.6875rem]">
          {formatPrice(range.min)} – {formatPrice(range.max)}
        </p>
        <Button type="submit" size="sm" variant="secondary" className="h-7 px-2.5 text-xs">
          Apply
        </Button>
      </div>
    </form>
  );
}

function NumberBox({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  label: string;
}) {
  return (
    <div className="relative flex-1">
      <span className="text-ink-3 pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-xs">
        £
      </span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="border-line bg-surface focus:border-accent focus:ring-accent/12 h-8 w-full rounded-lg border pr-2 pl-5 text-xs focus:ring-4 focus:outline-none"
      />
    </div>
  );
}

export function SortSelect({ className }: { className?: string }) {
  const { searchParams, set } = useFilterParams();
  const current = searchParams.get("sort") ?? "featured";

  return (
    <div className={cn("relative", className)}>
      <select
        value={current}
        onChange={(e) => set("sort", e.target.value === "featured" ? null : e.target.value)}
        aria-label="Sort products"
        className="border-line bg-surface hover:border-line-strong focus:border-accent h-9 cursor-pointer appearance-none rounded-lg border pr-8 pl-3 text-xs font-medium focus:outline-none"
      >
        {SORT_LABELS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      <svg
        viewBox="0 0 20 20"
        className="text-ink-3 pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden
      >
        <path d="M6 8l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

/** Chips summarising what's applied, each individually removable. */
export function ActiveFilters() {
  const { searchParams, toggle, set, commit, router, pathname } = useFilterParams();
  const chips: { label: string; onRemove: () => void }[] = [];

  for (const brand of searchParams.getAll("brand").flatMap((v) => v.split(",")).filter(Boolean)) {
    chips.push({ label: brand, onRemove: () => toggle("brand", brand) });
  }
  for (const tag of searchParams.getAll("tag").flatMap((v) => v.split(",")).filter(Boolean)) {
    chips.push({ label: tag.replace(/-/g, " "), onRemove: () => toggle("tag", tag) });
  }
  const sub = searchParams.get("sub");
  if (sub) chips.push({ label: sub, onRemove: () => set("sub", null) });

  const min = searchParams.get("min");
  const max = searchParams.get("max");
  if (min || max) {
    chips.push({
      label: `£${min || "0"} – £${max || "∞"}`,
      onRemove: () =>
        commit((p) => {
          p.delete("min");
          p.delete("max");
        }),
    });
  }
  const rating = searchParams.get("rating");
  if (rating) chips.push({ label: `${rating}★ & up`, onRemove: () => set("rating", null) });
  if (searchParams.get("stock") === "1")
    chips.push({ label: "In stock", onRemove: () => set("stock", null) });
  if (searchParams.get("sale") === "1")
    chips.push({ label: "On sale", onRemove: () => set("sale", null) });

  if (!chips.length) return null;

  function clearAll() {
    const params = new URLSearchParams();
    // Keep the free-text query and sort; drop every facet.
    const q = searchParams.get("q");
    const sort = searchParams.get("sort");
    if (q) params.set("q", q);
    if (sort) params.set("sort", sort);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {chips.map((chip, i) => (
        <button
          key={`${chip.label}-${i}`}
          onClick={chip.onRemove}
          className="border-line bg-surface hover:border-sale hover:text-sale inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs capitalize transition-colors"
        >
          {chip.label}
          <X className="size-3" />
        </button>
      ))}
      <button
        onClick={clearAll}
        className="text-ink-2 hover:text-ink ml-1 text-xs underline underline-offset-2"
      >
        Clear all
      </button>
    </div>
  );
}

/** Mobile: the same sidebar inside a slide-up sheet. */
export function MobileFilterButton({ facets, activeCount }: { facets: Facets; activeCount: number }) {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="lg:hidden">
        <SlidersHorizontal className="size-3.5" />
        Filters
        {activeCount > 0 && <Badge tone="accent">{activeCount}</Badge>}
      </Button>

      {open && (
        <div className="fixed inset-0 z-100 lg:hidden">
          <div className="absolute inset-0 bg-black/45" onClick={() => setOpen(false)} />
          <div className="bg-canvas absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-2xl shadow-2xl">
            <div className="border-line flex items-center justify-between border-b px-5 py-4">
              <p className="font-semibold">Filters</p>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setOpen(false)}
                aria-label="Close filters"
              >
                <X className="size-4" />
              </Button>
            </div>
            <div className="scroll-slim flex-1 overflow-y-auto p-5">
              <FilterSidebar facets={facets} />
            </div>
            <div className="border-line border-t p-4">
              <Button className="w-full" variant="primary" onClick={() => setOpen(false)}>
                Show {facets.total} results
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
