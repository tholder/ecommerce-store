"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronDown,
  Heart,
  Minus,
  Plus,
  RefreshCw,
  Ruler,
  ShieldCheck,
  Truck,
} from "lucide-react";
import Image from "next/image";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge, Divider, Stars } from "@/components/ui/primitives";
import { useCart } from "@/lib/cart";
import type { Product } from "@/lib/types";
import { cn, discountPercent, formatPrice } from "@/lib/utils";

export function ProductGallery({ product }: { product: Product }) {
  const [active, setActive] = React.useState(0);

  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row">
      <div className="flex gap-3 sm:flex-col">
        {product.images.map((src, i) => (
          <button
            key={src}
            onClick={() => setActive(i)}
            aria-label={`View image ${i + 1} of ${product.images.length}`}
            className={cn(
              "relative size-16 shrink-0 overflow-hidden rounded-lg border transition-all sm:size-20",
              i === active
                ? "border-accent ring-accent/25 ring-2"
                : "border-line hover:border-line-strong opacity-70 hover:opacity-100",
            )}
          >
            <Image src={src} alt="" fill sizes="80px" className="object-cover" />
          </button>
        ))}
      </div>

      <div className="bg-surface-2 border-line relative aspect-4/5 flex-1 overflow-hidden rounded-card border">
        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            initial={{ opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0"
          >
            <Image
              src={product.images[active]}
              alt={product.name}
              fill
              priority
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="object-cover"
            />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

export function ProductPurchasePanel({ product }: { product: Product }) {
  const add = useCart((s) => s.add);
  const [color, setColor] = React.useState(product.colors[0]);
  const [size, setSize] = React.useState(product.sizes[0]);
  const [quantity, setQuantity] = React.useState(1);
  const [saved, setSaved] = React.useState(false);
  const [added, setAdded] = React.useState(false);

  const off = discountPercent(product.price, product.compareAtPrice);
  const soldOut = product.stock === 0;
  const lowStock = product.stock > 0 && product.stock < 10;

  function handleAdd() {
    add(product, { color, size }, quantity);
    setAdded(true);
    toast.success(`${product.name} added to bag`, {
      description: [color, size, `× ${quantity}`].filter(Boolean).join(" · "),
    });
    window.setTimeout(() => setAdded(false), 1600);
  }

  return (
    <div>
      <p className="text-ink-3 text-[0.6875rem] font-semibold tracking-[0.12em] uppercase">
        {product.brand}
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-[-0.025em] text-balance sm:text-4xl">
        {product.name}
      </h1>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Stars rating={product.rating} count={product.reviewCount} size="md" />
        <span className="text-ink-3 text-xs">SKU {product.sku}</span>
      </div>

      <div className="tabular mt-5 flex flex-wrap items-baseline gap-3">
        <span className={cn("text-2xl font-semibold", off && "text-sale")}>
          {formatPrice(product.price)}
        </span>
        {product.compareAtPrice && (
          <>
            <span className="text-ink-3 text-base line-through">
              {formatPrice(product.compareAtPrice)}
            </span>
            <Badge tone="sale">Save {off}%</Badge>
          </>
        )}
      </div>
      <p className="text-ink-3 mt-1 text-xs">Includes VAT. Delivery calculated at checkout.</p>

      <Divider className="my-6" />

      {product.colors.length > 0 && (
        <Selector
          label="Colour"
          value={color}
          options={product.colors}
          onChange={setColor}
          renderOption={(option, isActive) => (
            <span className="flex items-center gap-2">
              <span
                aria-hidden
                className="border-line-strong size-3 rounded-full border"
                style={{ background: colorSwatch(option) }}
              />
              {option}
              {isActive && <Check className="size-3" />}
            </span>
          )}
        />
      )}

      {product.sizes.length > 0 && (
        <div className="mt-5">
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-sm font-medium">
              Size <span className="text-ink-3 font-normal">· {size}</span>
            </p>
            <button className="text-ink-2 hover:text-ink inline-flex items-center gap-1 text-xs underline underline-offset-2">
              <Ruler className="size-3" /> Size guide
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {product.sizes.map((s) => (
              <button
                key={s}
                onClick={() => setSize(s)}
                className={cn(
                  "tabular min-w-11 rounded-lg border px-3 py-2 text-sm transition-colors",
                  s === size
                    ? "border-ink bg-ink text-canvas font-medium"
                    : "border-line text-ink-2 hover:border-line-strong hover:text-ink",
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 flex items-center gap-3">
        <div className="border-line inline-flex items-center rounded-xl border">
          <button
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={quantity <= 1}
            className="text-ink-2 hover:text-ink hover:bg-surface-2 rounded-l-xl px-3 py-2.5 transition-colors disabled:opacity-35"
            aria-label="Decrease quantity"
          >
            <Minus className="size-3.5" />
          </button>
          <span className="tabular w-10 text-center text-sm font-medium">{quantity}</span>
          <button
            onClick={() => setQuantity((q) => Math.min(Math.max(product.stock, 1), q + 1))}
            disabled={quantity >= product.stock}
            className="text-ink-2 hover:text-ink hover:bg-surface-2 rounded-r-xl px-3 py-2.5 transition-colors disabled:opacity-35"
            aria-label="Increase quantity"
          >
            <Plus className="size-3.5" />
          </button>
        </div>

        <Button
          variant="accent"
          size="lg"
          className="flex-1"
          onClick={handleAdd}
          disabled={soldOut}
          data-testid="add-to-bag"
        >
          {added ? (
            <>
              <Check className="size-4" /> Added to bag
            </>
          ) : soldOut ? (
            "Sold out"
          ) : (
            <>Add to bag · {formatPrice(product.price * quantity)}</>
          )}
        </Button>

        <Button
          variant="outline"
          size="icon"
          className="size-12 shrink-0"
          onClick={() => {
            setSaved((v) => !v);
            toast(saved ? "Removed from wishlist" : "Saved to wishlist");
          }}
          aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
          aria-pressed={saved}
        >
          <Heart className={cn("size-4.5", saved && "fill-sale text-sale")} />
        </Button>
      </div>

      <div className="mt-3 text-xs">
        {soldOut ? (
          <p className="text-sale font-medium">Out of stock — join the waitlist below.</p>
        ) : lowStock ? (
          <p className="text-warn font-medium">Only {product.stock} left in stock</p>
        ) : (
          <p className="text-success font-medium">In stock · {product.stock} available</p>
        )}
      </div>

      <ul className="border-line mt-6 grid gap-3 border-t pt-6 text-xs sm:grid-cols-3">
        {(
          [
            [Truck, "Free UK delivery over £75"],
            [RefreshCw, "30-day free returns"],
            [ShieldCheck, "2-year guarantee"],
          ] as const
        ).map(([Icon, label]) => (
          <li key={label} className="text-ink-2 flex items-start gap-2">
            <Icon className="text-accent mt-px size-3.5 shrink-0" />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Selector({
  label,
  value,
  options,
  onChange,
  renderOption,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
  renderOption: (option: string, isActive: boolean) => React.ReactNode;
}) {
  return (
    <div>
      <p className="mb-2.5 text-sm font-medium">
        {label} <span className="text-ink-3 font-normal">· {value}</span>
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            onClick={() => onChange(option)}
            className={cn(
              "rounded-lg border px-3 py-2 text-xs transition-colors",
              option === value
                ? "border-ink bg-surface-2 font-medium"
                : "border-line text-ink-2 hover:border-line-strong hover:text-ink",
            )}
          >
            {renderOption(option, option === value)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Maps our colour names onto approximate swatch values. */
function colorSwatch(name: string): string {
  const map: Record<string, string> = {
    Charcoal: "#3a3a3c",
    Bone: "#e8e2d5",
    Olive: "#6b6f47",
    Navy: "#2a3a52",
    Rust: "#9c5533",
    Sand: "#d6c3a5",
    Forest: "#39513f",
    Black: "#1c1c1e",
    Ecru: "#efe8dc",
    Slate: "#68717d",
    Clay: "#b08268",
    Ink: "#232433",
  };
  return map[name] ?? "#999";
}

export function Accordion({
  items,
}: {
  items: { title: string; content: React.ReactNode }[];
}) {
  const [open, setOpen] = React.useState<number | null>(0);

  return (
    <div className="border-line divide-line divide-y border-y">
      {items.map((item, i) => (
        <div key={item.title}>
          <button
            onClick={() => setOpen(open === i ? null : i)}
            aria-expanded={open === i}
            className="flex w-full items-center justify-between gap-4 py-4 text-left"
          >
            <span className="text-sm font-medium">{item.title}</span>
            <ChevronDown
              className={cn(
                "text-ink-3 size-4 shrink-0 transition-transform duration-200",
                open === i && "rotate-180",
              )}
            />
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="overflow-hidden"
              >
                <div className="text-ink-2 pb-5 text-sm leading-relaxed">{item.content}</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}
