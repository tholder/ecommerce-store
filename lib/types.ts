export type ProductStatus = "active" | "draft" | "archived";

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  /** Short one-liner used on cards and meta descriptions. */
  tagline: string;
  category: string;
  subcategory: string;
  brand: string;
  /** Minor units (pence/cents) to avoid float drift. */
  price: number;
  /** Optional "was" price, in minor units. */
  compareAtPrice: number | null;
  sku: string;
  stock: number;
  rating: number;
  reviewCount: number;
  tags: string[];
  images: string[];
  colors: string[];
  sizes: string[];
  featured: boolean;
  status: ProductStatus;
  createdAt: string;
}

export interface CartLine {
  productId: string;
  slug: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  variant: { color?: string; size?: string };
}

export type OrderStatus = "pending" | "paid" | "fulfilled" | "cancelled" | "refunded";

export interface Order {
  id: string;
  number: string;
  createdAt: string;
  status: OrderStatus;
  customer: { name: string; email: string };
  shipping: {
    line1: string;
    line2?: string;
    city: string;
    postcode: string;
    country: string;
  };
  lines: CartLine[];
  subtotal: number;
  shippingCost: number;
  tax: number;
  total: number;
  /** Discount code applied at checkout, if any. */
  discountCode: string | null;
  discount: number;
}

export interface Category {
  slug: string;
  name: string;
  blurb: string;
  image: string;
  subcategories: string[];
}

export interface ImportIssue {
  row: number;
  field: string;
  message: string;
  severity: "error" | "warning";
}

export interface ImportResult {
  created: number;
  updated: number;
  skipped: number;
  issues: ImportIssue[];
  /** Products that would be written — populated on dry runs. */
  preview: Product[];
}
