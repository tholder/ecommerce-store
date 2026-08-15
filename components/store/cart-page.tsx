"use client";

import { Minus, Plus, ShoppingBag, Tag, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";

import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Card, EmptyState, Skeleton } from "@/components/ui/primitives";
import { computeTotals, lineKey, useCart } from "@/lib/cart";
import { cn, formatPrice } from "@/lib/utils";

export function CartPageContents() {
  const { lines, hydrated, remove, setQuantity, clear, discountCode, applyDiscount, removeDiscount } =
    useCart();
  const [code, setCode] = React.useState("");
  const totals = computeTotals(lines, discountCode);

  // Until localStorage has been read, the server and client disagree about the
  // cart's contents — show a placeholder rather than flashing "empty".
  if (!hydrated) {
    return (
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="mt-10">
        <EmptyState
          icon={<ShoppingBag className="size-8" />}
          title="Your bag is empty"
          description="Have a look through the collections — there's a good chance something in there will do the job."
          action={
            <ButtonLink href="/products" variant="primary">
              Start shopping
            </ButtonLink>
          }
        />
      </div>
    );
  }

  function handleApplyCode(e: React.FormEvent) {
    e.preventDefault();
    if (applyDiscount(code)) {
      toast.success(`Code ${code.trim().toUpperCase()} applied`);
      setCode("");
    } else {
      toast.error("That code isn't recognised", { description: "Try WELCOME10 or AURORA15." });
    }
  }

  return (
    <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1fr_22rem]">
      <div>
        <ul className="border-line divide-line divide-y border-y">
          {lines.map((line) => {
            const key = lineKey(line.productId, line.variant);
            const variantLabel = [line.variant.color, line.variant.size]
              .filter(Boolean)
              .join(" · ");

            return (
              <li key={key} className="flex gap-4 py-5">
                <Link
                  href={`/products/${line.slug}`}
                  className="bg-surface-2 border-line relative size-24 shrink-0 overflow-hidden rounded-lg border sm:size-28"
                >
                  <Image
                    src={line.image}
                    alt={line.name}
                    fill
                    sizes="112px"
                    className="object-cover"
                  />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/products/${line.slug}`}
                        className="hover:text-accent font-medium transition-colors"
                      >
                        {line.name}
                      </Link>
                      {variantLabel && (
                        <p className="text-ink-3 mt-0.5 text-xs">{variantLabel}</p>
                      )}
                      <p className="text-ink-2 tabular mt-1 text-xs">
                        {formatPrice(line.price)} each
                      </p>
                    </div>
                    <p className="tabular shrink-0 font-semibold">
                      {formatPrice(line.price * line.quantity)}
                    </p>
                  </div>

                  <div className="mt-auto flex items-center gap-3 pt-3">
                    <div className="border-line inline-flex items-center rounded-lg border">
                      <button
                        onClick={() => setQuantity(key, line.quantity - 1)}
                        className="text-ink-2 hover:text-ink hover:bg-surface-2 rounded-l-lg px-2.5 py-2 transition-colors"
                        aria-label={`Decrease quantity of ${line.name}`}
                      >
                        <Minus className="size-3" />
                      </button>
                      <span className="tabular w-9 text-center text-sm">{line.quantity}</span>
                      <button
                        onClick={() => setQuantity(key, line.quantity + 1)}
                        className="text-ink-2 hover:text-ink hover:bg-surface-2 rounded-r-lg px-2.5 py-2 transition-colors"
                        aria-label={`Increase quantity of ${line.name}`}
                      >
                        <Plus className="size-3" />
                      </button>
                    </div>
                    <button
                      onClick={() => remove(key)}
                      className="text-ink-3 hover:text-sale inline-flex items-center gap-1.5 text-xs transition-colors"
                    >
                      <Trash2 className="size-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-5 flex items-center justify-between">
          <ButtonLink href="/products" variant="ghost" size="sm">
            ← Continue shopping
          </ButtonLink>
          <button
            onClick={() => {
              clear();
              toast("Bag emptied");
            }}
            className="text-ink-3 hover:text-sale text-xs underline underline-offset-2"
          >
            Empty bag
          </button>
        </div>
      </div>

      <Card className="sticky top-24 p-5">
        <h2 className="font-semibold">Order summary</h2>

        <div className="mt-4">
          {discountCode ? (
            <div className="bg-accent-soft text-accent-ink flex items-center justify-between rounded-lg px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Tag className="size-3.5" />
                {discountCode} — {totals.discountLabel}
              </span>
              <button onClick={removeDiscount} className="underline underline-offset-2">
                Remove
              </button>
            </div>
          ) : (
            <form onSubmit={handleApplyCode} className="flex gap-2">
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Discount code"
                aria-label="Discount code"
                className="h-9 text-xs"
              />
              <Button type="submit" variant="secondary" size="sm">
                Apply
              </Button>
            </form>
          )}
        </div>

        <dl className="tabular border-line mt-5 space-y-2 border-t pt-4 text-sm">
          <Row label={`Subtotal (${totals.itemCount} items)`} value={formatPrice(totals.subtotal)} />
          {totals.discount > 0 && (
            <Row label="Discount" value={`−${formatPrice(totals.discount)}`} tone="sale" />
          )}
          <Row
            label="Delivery"
            value={totals.shipping === 0 ? "Free" : formatPrice(totals.shipping)}
          />
          <Row label="VAT (20%)" value={formatPrice(totals.tax)} />
          <div className="border-line mt-3 flex items-baseline justify-between border-t pt-3">
            <dt className="font-semibold">Total</dt>
            <dd className="text-lg font-semibold">{formatPrice(totals.total)}</dd>
          </div>
        </dl>

        <ButtonLink href="/checkout" variant="accent" size="lg" className="mt-5 w-full">
          Proceed to checkout
        </ButtonLink>

        <p className="text-ink-3 mt-3 text-center text-[0.6875rem] leading-relaxed">
          Secure checkout. This is a demo — no payment is taken and no card details are stored.
        </p>
      </Card>
    </div>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: "sale" }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-ink-2">{label}</dt>
      <dd className={cn(tone === "sale" && "text-sale")}>{value}</dd>
    </div>
  );
}
