import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  PoundSterling,
  Receipt,
  ShoppingCart,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { CategoryChart, RevenueChart } from "@/components/admin/charts";
import { ButtonLink } from "@/components/ui/button";
import { Badge, Card, Stat } from "@/components/ui/primitives";
import { ORDER_STATUS_TONE } from "@/lib/order-status";
import { getDashboardStats } from "@/lib/store";
import { formatCompactPrice, formatDate, formatNumber, formatPrice } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

export default async function AdminDashboardPage() {
  const stats = await getDashboardStats();

  // Compare the last 7 days against the 7 before, for the headline trend.
  const last7 = stats.series.slice(-7).reduce((s, d) => s + d.revenue, 0);
  const prev7 = stats.series.slice(-14, -7).reduce((s, d) => s + d.revenue, 0);
  const trend = prev7 > 0 ? ((last7 - prev7) / prev7) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-ink-2 mt-1 text-sm">
            {formatNumber(stats.orderCount)} orders across {formatNumber(stats.productCount)}{" "}
            products.
          </p>
        </div>
        <div className="flex gap-2">
          <ButtonLink href="/admin/import" variant="outline" size="sm">
            Import CSV
          </ButtonLink>
          <ButtonLink href="/admin/products/new" variant="primary" size="sm">
            New product
          </ButtonLink>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Revenue"
          value={formatCompactPrice(stats.revenue)}
          icon={<PoundSterling className="size-4" />}
          trend={{ value: trend }}
          hint="vs previous 7 days"
        />
        <Stat
          label="Orders"
          value={formatNumber(stats.orderCount)}
          icon={<Receipt className="size-4" />}
          hint={`${formatNumber(stats.unitsSold)} units sold`}
        />
        <Stat
          label="Average order"
          value={formatPrice(stats.avgOrderValue)}
          icon={<ShoppingCart className="size-4" />}
          hint="Including VAT and delivery"
        />
        <Stat
          label="Inventory value"
          value={formatCompactPrice(stats.inventoryValue)}
          icon={<Boxes className="size-4" />}
          hint={`${formatNumber(stats.activeCount)} active listings`}
        />
      </div>

      {(stats.outOfStock > 0 || stats.lowStock > 0) && (
        <Card className="border-warn/40 bg-warn-soft flex flex-wrap items-center gap-x-6 gap-y-2 p-4">
          <span className="text-warn inline-flex items-center gap-2 text-sm font-medium">
            <AlertTriangle className="size-4" /> Stock needs attention
          </span>
          <span className="text-warn text-xs">
            {formatNumber(stats.outOfStock)} out of stock · {formatNumber(stats.lowStock)} below 10
            units
          </span>
          <Link
            href="/admin/products?sort=stock-asc"
            className="text-warn ml-auto inline-flex items-center gap-1 text-xs font-medium underline underline-offset-2"
          >
            Review inventory <ArrowUpRight className="size-3" />
          </Link>
        </Card>
      )}

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card className="p-5">
          <div className="mb-4 flex items-baseline justify-between">
            <div>
              <h2 className="text-sm font-semibold">Revenue, last 30 days</h2>
              <p className="text-ink-3 mt-0.5 text-xs">Excludes cancelled orders</p>
            </div>
            <p className="tabular text-lg font-semibold">
              {formatCompactPrice(stats.series.reduce((s, d) => s + d.revenue, 0))}
            </p>
          </div>
          <RevenueChart data={stats.series} />
        </Card>

        <Card className="p-5">
          <h2 className="mb-4 text-sm font-semibold">Revenue by category</h2>
          <CategoryChart data={stats.byCategory} />
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="border-line flex items-center justify-between border-b px-5 py-3.5">
            <h2 className="text-sm font-semibold">Best sellers</h2>
            <Link href="/admin/products" className="text-accent text-xs font-medium">
              All products
            </Link>
          </div>
          <ul className="divide-line divide-y">
            {stats.topProducts.map(({ product, units }, i) => (
              <li key={product.id} className="flex items-center gap-3 px-5 py-3">
                <span className="text-ink-3 tabular w-4 text-xs">{i + 1}</span>
                <div className="bg-surface-2 border-line relative size-10 shrink-0 overflow-hidden rounded-lg border">
                  <Image src={product.images[0]} alt="" fill sizes="40px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/admin/products/${product.id}`}
                    className="hover:text-accent block truncate text-sm font-medium"
                  >
                    {product.name}
                  </Link>
                  <p className="text-ink-3 truncate text-xs">{product.brand}</p>
                </div>
                <div className="text-right">
                  <p className="tabular text-sm font-medium">{formatNumber(units)}</p>
                  <p className="text-ink-3 text-[0.6875rem]">units</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-line flex items-center justify-between border-b px-5 py-3.5">
            <h2 className="text-sm font-semibold">Recent orders</h2>
            <Link href="/admin/orders" className="text-accent text-xs font-medium">
              All orders
            </Link>
          </div>
          <ul className="divide-line divide-y">
            {stats.recentOrders.map((order) => (
              <li key={order.id} className="flex items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{order.customer.name}</p>
                  <p className="text-ink-3 truncate text-xs">
                    {order.number} · {formatDate(order.createdAt)}
                  </p>
                </div>
                <Badge tone={ORDER_STATUS_TONE[order.status]} className="capitalize">
                  {order.status}
                </Badge>
                <p className="tabular w-16 text-right text-sm font-medium">
                  {formatPrice(order.total)}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
