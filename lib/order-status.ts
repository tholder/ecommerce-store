import type { OrderStatus } from "@/lib/types";

export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "paid",
  "fulfilled",
  "cancelled",
  "refunded",
];

export const ORDER_STATUS_TONE: Record<
  OrderStatus,
  "neutral" | "accent" | "success" | "warn" | "sale"
> = {
  pending: "warn",
  paid: "accent",
  fulfilled: "success",
  cancelled: "neutral",
  refunded: "sale",
};
