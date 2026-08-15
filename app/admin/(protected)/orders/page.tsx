import { OrdersTable } from "@/components/admin/orders-table";
import { listOrders } from "@/lib/store";
import { formatNumber } from "@/lib/utils";

export const metadata = { title: "Orders" };

export default async function AdminOrdersPage() {
  const orders = await listOrders();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>
        <p className="text-ink-2 mt-1 text-sm">
          {formatNumber(orders.length)} orders. Click a row to see the items and delivery address.
        </p>
      </div>

      <OrdersTable orders={orders} />
    </div>
  );
}
