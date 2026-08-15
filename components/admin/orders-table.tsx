"use client";

import { ChevronDown, Search, X } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { setOrderStatus } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { ORDER_STATUSES, ORDER_STATUS_TONE } from "@/lib/order-status";
import type { Order, OrderStatus } from "@/lib/types";
import { cn, formatDateTime, formatNumber, formatPrice } from "@/lib/utils";

const PER_PAGE = 20;

export function OrdersTable({ orders }: { orders: Order[] }) {
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState<"all" | OrderStatus>("all");
  const [page, setPage] = React.useState(1);
  const [expanded, setExpanded] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();

  const filtered = React.useMemo(() => {
    const needle = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (status !== "all" && o.status !== status) return false;
      if (!needle) return true;
      return [o.number, o.customer.name, o.customer.email, o.shipping.city]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [orders, search, status]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);

  React.useEffect(() => setPage(1), [search, status]);

  function changeStatus(order: Order, next: OrderStatus) {
    startTransition(async () => {
      try {
        await setOrderStatus(order.id, next);
        toast.success(`${order.number} marked ${next}`);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not update the order");
      }
    });
  }

  const revenue = filtered
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.total, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="text-ink-3 pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order number, customer or email…"
            aria-label="Search orders"
            className="pl-9"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="text-ink-3 hover:text-ink absolute top-1/2 right-3 -translate-y-1/2"
              aria-label="Clear search"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value as typeof status)}
          aria-label="Filter by status"
          className="w-auto min-w-36"
        >
          <option value="all">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s} className="capitalize">
              {s}
            </option>
          ))}
        </Select>

        <div className="border-line bg-surface flex h-10 items-center gap-2 rounded-xl border px-3.5 text-xs">
          <span className="text-ink-3">Revenue</span>
          <span className="tabular font-semibold">{formatPrice(revenue)}</span>
        </div>
      </div>

      <Card className="overflow-hidden p-0">
        {visible.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No orders match"
              description="Try a different search term or clear the status filter."
            />
          </div>
        ) : (
          <div className="scroll-slim overflow-x-auto">
            <table className="w-full min-w-3xl text-sm">
              <thead>
                <tr className="border-line bg-surface-2 border-b text-left">
                  <th className="text-ink-2 px-4 py-2.5 text-xs font-medium">Order</th>
                  <th className="text-ink-2 px-3 py-2.5 text-xs font-medium">Customer</th>
                  <th className="text-ink-2 px-3 py-2.5 text-xs font-medium">Placed</th>
                  <th className="text-ink-2 px-3 py-2.5 text-right text-xs font-medium">Items</th>
                  <th className="text-ink-2 px-3 py-2.5 text-right text-xs font-medium">Total</th>
                  <th className="text-ink-2 px-3 py-2.5 text-xs font-medium">Status</th>
                  <th className="w-8 px-3 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {visible.map((order) => {
                  const isOpen = expanded === order.id;
                  const units = order.lines.reduce((n, l) => n + l.quantity, 0);

                  return (
                    <React.Fragment key={order.id}>
                      <tr
                        className="hover:bg-surface-2 cursor-pointer transition-colors"
                        onClick={() => setExpanded(isOpen ? null : order.id)}
                      >
                        <td className="px-4 py-2.5">
                          <span className="tabular font-medium">{order.number}</span>
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="truncate font-medium">{order.customer.name}</p>
                          <p className="text-ink-3 truncate text-xs">{order.customer.email}</p>
                        </td>
                        <td className="text-ink-2 px-3 py-2.5 text-xs">
                          {formatDateTime(order.createdAt)}
                        </td>
                        <td className="tabular px-3 py-2.5 text-right text-xs">{units}</td>
                        <td className="tabular px-3 py-2.5 text-right font-medium">
                          {formatPrice(order.total)}
                        </td>
                        <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={order.status}
                            disabled={pending}
                            onChange={(e) => changeStatus(order, e.target.value as OrderStatus)}
                            aria-label={`Status for ${order.number}`}
                            className="border-line bg-surface hover:border-line-strong focus:border-accent h-7 cursor-pointer rounded-md border px-2 text-xs capitalize focus:outline-none"
                          >
                            {ORDER_STATUSES.map((s) => (
                              <option key={s} value={s} className="capitalize">
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-2.5">
                          <ChevronDown
                            className={cn(
                              "text-ink-3 size-4 transition-transform",
                              isOpen && "rotate-180",
                            )}
                          />
                        </td>
                      </tr>

                      {isOpen && (
                        <tr className="bg-surface-2">
                          <td colSpan={7} className="px-4 py-4">
                            <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
                              <div>
                                <p className="text-ink-3 mb-2 text-[0.6875rem] font-semibold tracking-wide uppercase">
                                  Items
                                </p>
                                <ul className="space-y-1.5">
                                  {order.lines.map((line, i) => (
                                    <li
                                      key={`${line.productId}-${i}`}
                                      className="flex items-baseline justify-between gap-3 text-xs"
                                    >
                                      <span className="min-w-0 flex-1 truncate">
                                        <span className="tabular text-ink-3">
                                          {line.quantity}×
                                        </span>{" "}
                                        {line.name}
                                        {(line.variant.color || line.variant.size) && (
                                          <span className="text-ink-3">
                                            {" "}
                                            (
                                            {[line.variant.color, line.variant.size]
                                              .filter(Boolean)
                                              .join(", ")}
                                            )
                                          </span>
                                        )}
                                      </span>
                                      <span className="tabular shrink-0">
                                        {formatPrice(line.price * line.quantity)}
                                      </span>
                                    </li>
                                  ))}
                                </ul>

                                <dl className="border-line tabular mt-3 space-y-1 border-t pt-2 text-xs">
                                  <div className="flex justify-between">
                                    <dt className="text-ink-3">Subtotal</dt>
                                    <dd>{formatPrice(order.subtotal)}</dd>
                                  </div>
                                  {order.discount > 0 && (
                                    <div className="flex justify-between">
                                      <dt className="text-ink-3">
                                        Discount ({order.discountCode})
                                      </dt>
                                      <dd className="text-sale">−{formatPrice(order.discount)}</dd>
                                    </div>
                                  )}
                                  <div className="flex justify-between">
                                    <dt className="text-ink-3">Delivery</dt>
                                    <dd>
                                      {order.shippingCost === 0
                                        ? "Free"
                                        : formatPrice(order.shippingCost)}
                                    </dd>
                                  </div>
                                  <div className="flex justify-between">
                                    <dt className="text-ink-3">VAT</dt>
                                    <dd>{formatPrice(order.tax)}</dd>
                                  </div>
                                  <div className="border-line flex justify-between border-t pt-1 font-semibold">
                                    <dt>Total</dt>
                                    <dd>{formatPrice(order.total)}</dd>
                                  </div>
                                </dl>
                              </div>

                              <div>
                                <p className="text-ink-3 mb-2 text-[0.6875rem] font-semibold tracking-wide uppercase">
                                  Delivery address
                                </p>
                                <address className="text-xs not-italic leading-relaxed">
                                  {order.customer.name}
                                  <br />
                                  {order.shipping.line1}
                                  {order.shipping.line2 && (
                                    <>
                                      <br />
                                      {order.shipping.line2}
                                    </>
                                  )}
                                  <br />
                                  {order.shipping.city}, {order.shipping.postcode}
                                  <br />
                                  {order.shipping.country}
                                </address>
                                <Badge
                                  tone={ORDER_STATUS_TONE[order.status]}
                                  className="mt-3 capitalize"
                                >
                                  {order.status}
                                </Badge>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > 0 && (
          <div className="border-line flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
            <p className="text-ink-3 text-xs">
              Showing{" "}
              <span className="tabular text-ink-2 font-medium">
                {(currentPage - 1) * PER_PAGE + 1}–
                {Math.min(currentPage * PER_PAGE, filtered.length)}
              </span>{" "}
              of{" "}
              <span className="tabular text-ink-2 font-medium">
                {formatNumber(filtered.length)}
              </span>
            </p>
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="outline"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span className="tabular text-ink-2 px-2 text-xs">
                {currentPage} / {pageCount}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={currentPage >= pageCount}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
