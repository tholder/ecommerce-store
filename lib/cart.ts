"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import { DISCOUNT_CODES, lineKey } from "@/lib/pricing";
import type { CartLine, Product } from "@/lib/types";

// Re-exported so client components can keep importing everything cart-related
// from one place. Server code must import from `@/lib/pricing` directly.
export {
  computeTotals,
  DISCOUNT_CODES,
  FREE_SHIPPING_THRESHOLD,
  lineKey,
  STANDARD_SHIPPING,
  TAX_RATE,
  type CartTotals,
} from "@/lib/pricing";

interface CartState {
  lines: CartLine[];
  isOpen: boolean;
  discountCode: string | null;
  /** Set once the persisted state has been read, to avoid hydration mismatches. */
  hydrated: boolean;

  add: (product: Product, variant?: CartLine["variant"], quantity?: number) => void;
  remove: (key: string) => void;
  setQuantity: (key: string, quantity: number) => void;
  clear: () => void;
  applyDiscount: (code: string) => boolean;
  removeDiscount: () => void;
  open: () => void;
  close: () => void;
  toggle: () => void;
  markHydrated: () => void;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      isOpen: false,
      discountCode: null,
      hydrated: false,

      add: (product, variant = {}, quantity = 1) => {
        const resolved: CartLine["variant"] = {
          color: variant.color ?? product.colors[0],
          size: variant.size ?? (product.sizes.length ? product.sizes[0] : undefined),
        };
        const key = lineKey(product.id, resolved);
        const lines = [...get().lines];
        const existing = lines.findIndex((l) => lineKey(l.productId, l.variant) === key);

        if (existing >= 0) {
          // Never let the cart exceed what's actually on the shelf.
          const next = Math.min(lines[existing].quantity + quantity, Math.max(product.stock, 1));
          lines[existing] = { ...lines[existing], quantity: next };
        } else {
          lines.push({
            productId: product.id,
            slug: product.slug,
            name: product.name,
            price: product.price,
            image: product.images[0],
            quantity: Math.min(quantity, Math.max(product.stock, 1)),
            variant: resolved,
          });
        }
        set({ lines, isOpen: true });
      },

      remove: (key) =>
        set((s) => ({ lines: s.lines.filter((l) => lineKey(l.productId, l.variant) !== key) })),

      setQuantity: (key, quantity) =>
        set((s) => ({
          lines:
            quantity <= 0
              ? s.lines.filter((l) => lineKey(l.productId, l.variant) !== key)
              : s.lines.map((l) =>
                  lineKey(l.productId, l.variant) === key
                    ? { ...l, quantity: Math.min(quantity, 99) }
                    : l,
                ),
        })),

      clear: () => set({ lines: [], discountCode: null }),

      applyDiscount: (code) => {
        const normalised = code.trim().toUpperCase();
        if (!DISCOUNT_CODES[normalised]) return false;
        set({ discountCode: normalised });
        return true;
      },

      removeDiscount: () => set({ discountCode: null }),

      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
      toggle: () => set((s) => ({ isOpen: !s.isOpen })),
      markHydrated: () => set({ hydrated: true }),
    }),
    {
      name: "aurora-cart",
      // `isOpen` is UI state — persisting it would pop the drawer open on load.
      partialize: (s) => ({ lines: s.lines, discountCode: s.discountCode }),
      // Fires after localStorage is read; components gate on `hydrated` so the
      // server-rendered empty cart and the client's stored cart never disagree.
      onRehydrateStorage: () => (state) => state?.markHydrated(),
    },
  ),
);

