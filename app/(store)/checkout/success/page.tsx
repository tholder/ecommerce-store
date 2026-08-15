import { Check, Mail, Package, Truck } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/button";
import { Badge, Card, Divider } from "@/components/ui/primitives";
import { getOrder } from "@/lib/store";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Order confirmed",
  robots: { index: false },
};

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order: orderNumber } = await searchParams;
  const order = orderNumber ? await getOrder(orderNumber) : null;

  return (
    <div className="container-page py-14">
      <div className="mx-auto max-w-2xl">
        <div className="animate-fade-up text-center">
          <div className="bg-success-soft text-success mx-auto flex size-14 items-center justify-center rounded-full">
            <Check className="size-7" strokeWidth={2.5} />
          </div>
          <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">
            Thank you{order ? `, ${order.customer.name.split(" ")[0]}` : ""}
          </h1>
          <p className="text-ink-2 mt-3 text-sm leading-relaxed">
            Your order is confirmed. We've sent a receipt
            {order ? ` to ${order.customer.email}` : ""} and you'll get tracking details as soon as
            it ships.
          </p>
          {orderNumber && (
            <p className="mt-4">
              <Badge tone="accent" className="text-xs">
                Order {orderNumber}
              </Badge>
            </p>
          )}
        </div>

        {order ? (
          <Card className="mt-10 overflow-hidden">
            <div className="border-line bg-surface-2 flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5">
              <div>
                <p className="text-ink-3 text-[0.6875rem] tracking-wide uppercase">Placed</p>
                <p className="text-sm font-medium">{formatDate(order.createdAt)}</p>
              </div>
              <div className="text-right">
                <p className="text-ink-3 text-[0.6875rem] tracking-wide uppercase">Total paid</p>
                <p className="tabular text-sm font-semibold">{formatPrice(order.total)}</p>
              </div>
            </div>

            <ul className="divide-line divide-y">
              {order.lines.map((line, i) => (
                <li key={`${line.productId}-${i}`} className="flex gap-3.5 px-5 py-4">
                  <Link
                    href={`/products/${line.slug}`}
                    className="bg-surface-2 border-line relative size-16 shrink-0 overflow-hidden rounded-lg border"
                  >
                    <Image src={line.image} alt="" fill sizes="64px" className="object-cover" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${line.slug}`}
                      className="hover:text-accent text-sm font-medium"
                    >
                      {line.name}
                    </Link>
                    <p className="text-ink-3 mt-0.5 text-xs">
                      {[line.variant.color, line.variant.size, `Qty ${line.quantity}`]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <p className="tabular text-sm font-medium">
                    {formatPrice(line.price * line.quantity)}
                  </p>
                </li>
              ))}
            </ul>

            <div className="border-line border-t px-5 py-4">
              <dl className="tabular space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-2">Subtotal</dt>
                  <dd>{formatPrice(order.subtotal)}</dd>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-ink-2">Discount ({order.discountCode})</dt>
                    <dd className="text-sale">−{formatPrice(order.discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-ink-2">Delivery</dt>
                  <dd>{order.shippingCost === 0 ? "Free" : formatPrice(order.shippingCost)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-2">VAT</dt>
                  <dd>{formatPrice(order.tax)}</dd>
                </div>
                <Divider className="my-2" />
                <div className="flex justify-between font-semibold">
                  <dt>Total</dt>
                  <dd>{formatPrice(order.total)}</dd>
                </div>
              </dl>
            </div>

            <div className="border-line bg-surface-2 border-t px-5 py-4">
              <p className="text-ink-3 text-[0.6875rem] tracking-wide uppercase">Shipping to</p>
              <address className="mt-1 text-sm not-italic">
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
            </div>
          </Card>
        ) : (
          <Card className="mt-10 p-6 text-center">
            <p className="text-ink-2 text-sm">
              We couldn't find the details for that order number. If you've just placed an order,
              your confirmation email will have everything you need.
            </p>
            <p className="text-ink-3 mt-2 text-xs">
              (In this demo, orders live in the server's memory — a redeploy or a cold start clears
              them.)
            </p>
          </Card>
        )}

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {(
            [
              [Mail, "Receipt sent", "Check your inbox for the confirmation."],
              [Package, "Packed in 48 hours", "We pick and pack every order by hand."],
              [Truck, "Tracked delivery", "You'll get a link as soon as it leaves us."],
            ] as const
          ).map(([Icon, title, body]) => (
            <div key={title} className="text-center">
              <div className="bg-accent-soft text-accent-ink mx-auto flex size-9 items-center justify-center rounded-full">
                <Icon className="size-4" />
              </div>
              <p className="mt-2.5 text-xs font-semibold">{title}</p>
              <p className="text-ink-3 mt-1 text-[0.6875rem] leading-relaxed">{body}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex justify-center gap-3">
          <ButtonLink href="/products" variant="primary">
            Continue shopping
          </ButtonLink>
          <ButtonLink href="/" variant="outline">
            Back to home
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
