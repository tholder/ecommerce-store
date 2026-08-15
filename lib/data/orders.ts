import { SEED_PRODUCTS } from "@/lib/data/catalog";
import type { CartLine, Order, OrderStatus } from "@/lib/types";

/** Deterministic order history so the admin dashboard has something to chart. */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(77341);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
const between = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

const FIRST = [
  "Amelia", "Noah", "Priya", "Marcus", "Yuki", "Elena", "Tom", "Fatima", "Oscar",
  "Ines", "Dmitri", "Grace", "Kofi", "Lucia", "Sven", "Aisha", "Hugo", "Mei",
  "Rafael", "Nora", "Jonas", "Zara", "Callum", "Anika",
];
const LAST = [
  "Whitfield", "Okonkwo", "Nakamura", "Bergström", "Delacroix", "Kowalski", "Ferreira",
  "Haddad", "Lindqvist", "Moreau", "Petrov", "Abebe", "Rosales", "Vandermeer",
  "O'Sullivan", "Baptiste", "Novak", "Chowdhury",
];
const CITIES: [string, string, string][] = [
  ["London", "EC1V 9NR", "United Kingdom"],
  ["Manchester", "M1 4BT", "United Kingdom"],
  ["Bristol", "BS1 5TR", "United Kingdom"],
  ["Edinburgh", "EH1 1RE", "United Kingdom"],
  ["Dublin", "D02 XY45", "Ireland"],
  ["Amsterdam", "1011 AB", "Netherlands"],
  ["Berlin", "10115", "Germany"],
  ["Lisbon", "1100-148", "Portugal"],
  ["Copenhagen", "1050", "Denmark"],
  ["Brighton", "BN1 1EE", "United Kingdom"],
];
const STREETS = [
  "Ashgrove Terrace", "Kiln Lane", "Marlborough Road", "Pier Street", "Foundry Walk",
  "Quarry Hill", "Wexford Close", "Saltmarsh Way", "Beaumont Rise", "Cooperage Yard",
];

const STATUS_WEIGHTS: [OrderStatus, number][] = [
  ["fulfilled", 0.58],
  ["paid", 0.2],
  ["pending", 0.1],
  ["cancelled", 0.07],
  ["refunded", 0.05],
];

function weightedStatus(): OrderStatus {
  const roll = rand();
  let acc = 0;
  for (const [status, weight] of STATUS_WEIGHTS) {
    acc += weight;
    if (roll <= acc) return status;
  }
  return "fulfilled";
}

const SELLABLE = SEED_PRODUCTS.filter((p) => p.status === "active");

function generateOrders(count: number): Order[] {
  const orders: Order[] = [];
  const today = Date.UTC(2026, 7, 14, 12, 0, 0);

  for (let i = 0; i < count; i++) {
    const first = pick(FIRST);
    const last = pick(LAST);
    const name = `${first} ${last}`;
    const email = `${first.toLowerCase()}.${last.toLowerCase().replace(/[^a-z]/g, "")}@example.com`;

    const lineCount = between(1, 4);
    const lines: CartLine[] = [];
    const usedProducts = new Set<string>();
    for (let l = 0; l < lineCount; l++) {
      const product = pick(SELLABLE);
      if (usedProducts.has(product.id)) continue;
      usedProducts.add(product.id);
      lines.push({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        price: product.price,
        image: product.images[0],
        quantity: between(1, 3),
        variant: {
          color: product.colors[0],
          size: product.sizes.length ? pick(product.sizes) : undefined,
        },
      });
    }
    if (!lines.length) continue;

    const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
    const discountCode = rand() < 0.18 ? pick(["WELCOME10", "AURORA15"]) : null;
    const discount = discountCode
      ? Math.round(subtotal * (discountCode === "AURORA15" ? 0.15 : 0.1))
      : 0;
    const shippingCost = subtotal - discount >= 7500 ? 0 : 495;
    const tax = Math.round((subtotal - discount) * 0.2);
    const total = subtotal - discount + shippingCost + tax;

    // Weight recent days more heavily so the 30-day chart trends upward.
    const skew = rand() ** 1.9;
    const daysAgo = Math.floor(skew * 89);
    const createdAt = new Date(today - daysAgo * 86400000 - between(0, 82800) * 1000).toISOString();
    const [city, postcode, country] = pick(CITIES);

    orders.push({
      id: `ord_${(30000 + i).toString(36)}`,
      number: `AUR-${11000 + i}`,
      createdAt,
      status: weightedStatus(),
      customer: { name, email },
      shipping: {
        line1: `${between(1, 240)} ${pick(STREETS)}`,
        city,
        postcode,
        country,
      },
      lines,
      subtotal,
      shippingCost,
      tax,
      total,
      discountCode,
      discount,
    });
  }

  return orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export const SEED_ORDERS: Order[] = generateOrders(240);
