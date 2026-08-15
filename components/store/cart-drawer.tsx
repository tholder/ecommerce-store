"use client";

import { AnimatePresence, motion } from "motion/react";
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Badge } from "@/components/ui/primitives";
import { computeTotals, lineKey, useCart } from "@/lib/cart";
import { cn, formatPrice } from "@/lib/utils";

export function CartDrawer() {
  const router = useRouter();
  const { lines, isOpen, close, remove, setQuantity, discountCode, applyDiscount, removeDiscount } =
    useCart();
  const [code, setCode] = React.useState("");
  const totals = computeTotals(lines, discountCode);
  const panelRef = React.useRef<HTMLDivElement>(null);

  // Lock body scroll and wire up Escape while the drawer is open.
  React.useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    panelRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, close]);

  function handleApplyCode(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    if (applyDiscount(code)) {
      toast.success(`Code ${code.trim().toUpperCase()} applied`);
      setCode("");
    } else {
      toast.error("That code isn't recognised", { description: "Try WELCOME10 or AURORA15." });
    }
  }

  const progress = Math.min(
    100,
    ((totals.subtotal - totals.discount) / (totals.subtotal - totals.discount + totals.freeShippingRemaining || 1)) * 100,
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-100" role="dialog" aria-modal="true" aria-label="Shopping bag">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={close}
          />

          <motion.div
            ref={panelRef}
            tabIndex={-1}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 320 }}
            className="bg-canvas absolute inset-y-0 right-0 flex w-full max-w-md flex-col shadow-2xl outline-none"
          >
            <header className="border-line flex items-center justify-between border-b px-5 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="size-4.5" />
                <h2 className="text-base font-semibold">Your bag</h2>
                {totals.itemCount > 0 && <Badge tone="neutral">{totals.itemCount}</Badge>}
              </div>
              <Button variant="ghost" size="icon-sm" onClick={close} aria-label="Close bag">
                <X className="size-4" />
              </Button>
            </header>

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
                <div className="bg-surface-2 text-ink-3 rounded-full p-5">
                  <ShoppingBag className="size-7" />
                </div>
                <div>
                  <p className="font-medium">Your bag is empty</p>
                  <p className="text-ink-2 mt-1 text-sm">
                    Once you add something, it will show up here.
                  </p>
                </div>
                <Button variant="primary" onClick={close}>
                  Keep shopping
                </Button>
              </div>
            ) : (
              <>
                {totals.freeShippingRemaining > 0 ? (
                  <div className="border-line bg-surface-2 border-b px-5 py-3">
                    <p className="text-ink-2 text-xs">
                      Add{" "}
                      <strong className="text-ink">
                        {formatPrice(totals.freeShippingRemaining)}
                      </strong>{" "}
                      more for free delivery
                    </p>
                    <div className="bg-line mt-2 h-1 overflow-hidden rounded-full">
                      <motion.div
                        className="bg-accent h-full rounded-full"
                        initial={false}
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 0.4, ease: "easeOut" }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="border-line bg-success-soft text-success border-b px-5 py-2.5 text-xs font-medium">
                    ✓ You've qualified for free delivery
                  </div>
                )}

                <div className="scroll-slim flex-1 overflow-y-auto px-5 py-4">
                  <ul className="space-y-4">
                    <AnimatePresence initial={false}>
                      {lines.map((line) => {
                        const key = lineKey(line.productId, line.variant);
                        const variantLabel = [line.variant.color, line.variant.size]
                          .filter(Boolean)
                          .join(" · ");
                        return (
                          <motion.li
                            key={key}
                            layout
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                            transition={{ duration: 0.2 }}
                            className="flex gap-3.5 overflow-hidden"
                          >
                            <Link
                              href={`/products/${line.slug}`}
                              onClick={close}
                              className="bg-surface-2 border-line relative size-20 shrink-0 overflow-hidden rounded-lg border"
                            >
                              <Image
                                src={line.image}
                                alt={line.name}
                                fill
                                sizes="80px"
                                className="object-cover"
                              />
                            </Link>

                            <div className="flex min-w-0 flex-1 flex-col">
                              <div className="flex items-start justify-between gap-2">
                                <Link
                                  href={`/products/${line.slug}`}
                                  onClick={close}
                                  className="hover:text-accent truncate text-sm font-medium"
                                >
                                  {line.name}
                                </Link>
                                <button
                                  onClick={() => remove(key)}
                                  className="text-ink-3 hover:text-sale shrink-0 transition-colors"
                                  aria-label={`Remove ${line.name}`}
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              </div>
                              {variantLabel && (
                                <p className="text-ink-3 mt-0.5 text-xs">{variantLabel}</p>
                              )}

                              <div className="mt-auto flex items-center justify-between pt-2">
                                <div className="border-line inline-flex items-center rounded-lg border">
                                  <button
                                    onClick={() => setQuantity(key, line.quantity - 1)}
                                    className="text-ink-2 hover:text-ink hover:bg-surface-2 rounded-l-lg px-2 py-1.5 transition-colors"
                                    aria-label="Decrease quantity"
                                  >
                                    <Minus className="size-3" />
                                  </button>
                                  <span className="tabular w-8 text-center text-xs font-medium">
                                    {line.quantity}
                                  </span>
                                  <button
                                    onClick={() => setQuantity(key, line.quantity + 1)}
                                    className="text-ink-2 hover:text-ink hover:bg-surface-2 rounded-r-lg px-2 py-1.5 transition-colors"
                                    aria-label="Increase quantity"
                                  >
                                    <Plus className="size-3" />
                                  </button>
                                </div>
                                <span className="tabular text-sm font-semibold">
                                  {formatPrice(line.price * line.quantity)}
                                </span>
                              </div>
                            </div>
                          </motion.li>
                        );
                      })}
                    </AnimatePresence>
                  </ul>
                </div>

                <footer className="border-line space-y-3 border-t px-5 py-4">
                  {discountCode ? (
                    <div className="bg-accent-soft text-accent-ink flex items-center justify-between rounded-lg px-3 py-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Tag className="size-3.5" />
                        {discountCode}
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

                  <dl className="tabular space-y-1.5 text-sm">
                    <Row label="Subtotal" value={formatPrice(totals.subtotal)} />
                    {totals.discount > 0 && (
                      <Row
                        label={`Discount (${discountCode})`}
                        value={`−${formatPrice(totals.discount)}`}
                        tone="sale"
                      />
                    )}
                    <Row
                      label="Delivery"
                      value={totals.shipping === 0 ? "Free" : formatPrice(totals.shipping)}
                    />
                    <Row label="VAT (20%)" value={formatPrice(totals.tax)} />
                    <div className="border-line mt-2 flex items-baseline justify-between border-t pt-2.5">
                      <dt className="font-semibold">Total</dt>
                      <dd className="text-base font-semibold">{formatPrice(totals.total)}</dd>
                    </div>
                  </dl>

                  <ButtonLink
                    href="/checkout"
                    variant="accent"
                    size="lg"
                    className="w-full"
                    onClick={close}
                  >
                    Checkout · {formatPrice(totals.total)}
                  </ButtonLink>
                  <button
                    onClick={() => {
                      close();
                      router.push("/cart");
                    }}
                    className="text-ink-2 hover:text-ink w-full text-center text-xs underline underline-offset-2"
                  >
                    View full bag
                  </button>
                </footer>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function Row({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "sale";
}) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-ink-2">{label}</dt>
      <dd className={cn(tone === "sale" && "text-sale")}>{value}</dd>
    </div>
  );
}
