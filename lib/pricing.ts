import type { CartLine } from "@/lib/types";

/**
 * Pricing rules, shared verbatim by the client cart and the server-side order
 * action.
 *
 * This module must stay free of "use client" and of any server-only import.
 * It previously lived in `lib/cart.ts`, but that file is a client module, so
 * importing these constants into a server action turned them into client
 * reference stubs and the checkout blew up with a DataCloneError. Keeping the
 * arithmetic here means both sides compute identical totals from one source.
 */

/** Free delivery threshold, in pence. */
export const FREE_SHIPPING_THRESHOLD = 7500;
export const STANDARD_SHIPPING = 495;
export const TAX_RATE = 0.2;

export const DISCOUNT_CODES: Record<string, { percent: number; label: string }> = {
  WELCOME10: { percent: 10, label: "10% off your first order" },
  AURORA15: { percent: 15, label: "15% off everything" },
  FREESHIP: { percent: 0, label: "Free delivery" },
};

/** A cart line is identified by product + variant, so sizes stack separately. */
export function lineKey(productId: string, variant: CartLine["variant"]): string {
  return `${productId}::${variant.color ?? ""}::${variant.size ?? ""}`;
}

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  discount: number;
  discountLabel: string | null;
  shipping: number;
  tax: number;
  total: number;
  freeShippingRemaining: number;
}

export function computeTotals(lines: CartLine[], discountCode: string | null): CartTotals {
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);

  const code = discountCode ? DISCOUNT_CODES[discountCode] : null;
  const discount = code ? Math.round(subtotal * (code.percent / 100)) : 0;
  const afterDiscount = subtotal - discount;

  const freeShipping =
    discountCode === "FREESHIP" || afterDiscount >= FREE_SHIPPING_THRESHOLD || subtotal === 0;
  const shipping = freeShipping ? 0 : STANDARD_SHIPPING;
  const tax = Math.round(afterDiscount * TAX_RATE);

  return {
    itemCount,
    subtotal,
    discount,
    discountLabel: code?.label ?? null,
    shipping,
    tax,
    total: afterDiscount + shipping + tax,
    freeShippingRemaining: Math.max(0, FREE_SHIPPING_THRESHOLD - afterDiscount),
  };
}
