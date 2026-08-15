"use server";

import { z } from "zod";

import {
  DISCOUNT_CODES,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING,
  TAX_RATE,
} from "@/lib/pricing";
import { createOrder, getManyByIds } from "@/lib/store";
import type { CartLine, Order } from "@/lib/types";

const CheckoutSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(120),
  email: z.email("Please enter a valid email address").max(200),
  line1: z.string().trim().min(3, "Please enter your address").max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2, "Please enter your town or city").max(100),
  postcode: z.string().trim().min(3, "Please enter your postcode").max(20),
  country: z.string().trim().min(2).max(80),
  discountCode: z.string().trim().max(40).nullable().optional(),
  lines: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(99),
        color: z.string().max(60).optional(),
        size: z.string().max(20).optional(),
      }),
    )
    .min(1, "Your bag is empty"),
});

export type CheckoutInput = z.input<typeof CheckoutSchema>;

export type CheckoutResult =
  | { ok: true; orderNumber: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/**
 * Places an order.
 *
 * Prices are re-read from the catalogue rather than taken from the request —
 * the client is free to lie about what things cost, so nothing price-related
 * from the browser is trusted. Card details are deliberately not part of the
 * payload: this demo takes no payment and stores no PAN.
 */
export async function placeOrder(input: CheckoutInput): Promise<CheckoutResult> {
  const parsed = CheckoutSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, error: "Please check the highlighted fields.", fieldErrors };
  }

  const data = parsed.data;
  const products = await getManyByIds(data.lines.map((l) => l.productId));
  const byId = new Map(products.map((p) => [p.id, p]));

  const lines: CartLine[] = [];
  for (const requested of data.lines) {
    const product = byId.get(requested.productId);
    if (!product) {
      return { ok: false, error: "One of the items in your bag is no longer available." };
    }
    if (product.stock <= 0) {
      return { ok: false, error: `${product.name} has sold out. Please remove it and try again.` };
    }
    lines.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      price: product.price, // authoritative, from the catalogue
      image: product.images[0],
      quantity: Math.min(requested.quantity, product.stock),
      variant: { color: requested.color, size: requested.size },
    });
  }

  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const codeKey = data.discountCode?.trim().toUpperCase() ?? null;
  const code = codeKey ? DISCOUNT_CODES[codeKey] : null;
  const discount = code ? Math.round(subtotal * (code.percent / 100)) : 0;
  const afterDiscount = subtotal - discount;
  const shippingCost =
    codeKey === "FREESHIP" || afterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING;
  const tax = Math.round(afterDiscount * TAX_RATE);

  const now = new Date();
  const suffix = Math.floor(now.getTime() % 100000)
    .toString()
    .padStart(5, "0");

  const order: Order = {
    id: `ord_${now.getTime().toString(36)}`,
    number: `AUR-${suffix}`,
    createdAt: now.toISOString(),
    status: "paid",
    customer: { name: data.name, email: data.email },
    shipping: {
      line1: data.line1,
      line2: data.line2 || undefined,
      city: data.city,
      postcode: data.postcode.toUpperCase(),
      country: data.country,
    },
    lines,
    subtotal,
    shippingCost,
    tax,
    total: afterDiscount + shippingCost + tax,
    discountCode: code ? codeKey : null,
    discount,
  };

  await createOrder(order);
  return { ok: true, orderNumber: order.number };
}
