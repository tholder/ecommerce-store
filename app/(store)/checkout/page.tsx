import type { Metadata } from "next";

import { CheckoutForm } from "@/components/store/checkout-form";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Checkout</h1>
      <p className="text-ink-2 mt-2 text-sm">
        Three short steps. You can review everything before placing the order.
      </p>
      <CheckoutForm />
    </div>
  );
}
