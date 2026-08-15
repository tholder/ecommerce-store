"use client";

import { Check, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";

import { Badge, Stars } from "@/components/ui/primitives";
import { useCart } from "@/lib/cart";
import type { Product } from "@/lib/types";
import { cn, discountPercent, formatPrice } from "@/lib/utils";

export function ProductCard({
  product,
  priority = false,
  className,
}: {
  product: Product;
  priority?: boolean;
  className?: string;
}) {
  const add = useCart((s) => s.add);
  const [justAdded, setJustAdded] = React.useState(false);
  const off = discountPercent(product.price, product.compareAtPrice);
  const soldOut = product.stock === 0;

  function handleAdd(event: React.MouseEvent) {
    // The whole card is a link — don't navigate when the quick-add is clicked.
    event.preventDefault();
    event.stopPropagation();
    if (soldOut) return;

    add(product);
    setJustAdded(true);
    toast.success(`${product.name} added to bag`, { description: formatPrice(product.price) });
    window.setTimeout(() => setJustAdded(false), 1400);
  }

  return (
    <Link
      href={`/products/${product.slug}`}
      className={cn("group focus-visible:outline-none", className)}
    >
      <article className="flex h-full flex-col">
        <div className="bg-surface-2 border-line relative aspect-4/5 overflow-hidden rounded-card border">
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 45vw"
            priority={priority}
            className={cn(
              "object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]",
              soldOut && "opacity-55 grayscale",
            )}
          />

          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
            <div className="flex flex-col items-start gap-1.5">
              {off && <Badge tone="sale">−{off}%</Badge>}
              {product.featured && !off && <Badge tone="accent">Featured</Badge>}
              {product.tags.includes("new-in") && !off && !product.featured && (
                <Badge tone="neutral">New in</Badge>
              )}
            </div>
            {soldOut && <Badge tone="outline">Sold out</Badge>}
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={soldOut}
            aria-label={soldOut ? `${product.name} is sold out` : `Add ${product.name} to bag`}
            className={cn(
              "bg-surface/90 text-ink absolute right-3 bottom-3 inline-flex size-9 items-center justify-center",
              "rounded-full shadow-lift backdrop-blur transition-all duration-200",
              "hover:bg-ink hover:text-canvas focus-visible:opacity-100",
              "opacity-0 group-hover:opacity-100 md:translate-y-1 md:group-hover:translate-y-0",
              "max-md:opacity-100 max-md:translate-y-0",
              soldOut && "hidden",
            )}
          >
            {justAdded ? <Check className="size-4" /> : <Plus className="size-4" />}
          </button>
        </div>

        <div className="mt-3 flex flex-1 flex-col">
          <p className="text-ink-3 text-[0.6875rem] font-medium tracking-[0.08em] uppercase">
            {product.brand}
          </p>
          <h3 className="group-hover:text-accent mt-1 text-sm leading-snug font-medium transition-colors">
            {product.name}
          </h3>

          <div className="mt-1.5">
            <Stars rating={product.rating} count={product.reviewCount} />
          </div>

          <div className="tabular mt-auto flex items-baseline gap-2 pt-2.5">
            <span className={cn("text-sm font-semibold", off && "text-sale")}>
              {formatPrice(product.price)}
            </span>
            {product.compareAtPrice && (
              <span className="text-ink-3 text-xs line-through">
                {formatPrice(product.compareAtPrice)}
              </span>
            )}
          </div>
        </div>
      </article>
    </Link>
  );
}

export function ProductCardSkeleton() {
  return (
    <div>
      <div className="skeleton aspect-4/5 rounded-card" />
      <div className="mt-3 space-y-2">
        <div className="skeleton h-2.5 w-16" />
        <div className="skeleton h-3.5 w-3/4" />
        <div className="skeleton h-3 w-24" />
        <div className="skeleton h-3.5 w-14" />
      </div>
    </div>
  );
}

export function ProductGrid({
  products,
  className,
  priorityCount = 4,
}: {
  products: Product[];
  className?: string;
  priorityCount?: number;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 xl:gap-x-6",
        className,
      )}
    >
      {products.map((product, i) => (
        <ProductCard key={product.id} product={product} priority={i < priorityCount} />
      ))}
    </div>
  );
}
