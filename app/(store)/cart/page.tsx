import type { Metadata } from "next";

import { CartPageContents } from "@/components/store/cart-page";

export const metadata: Metadata = {
  title: "Your bag",
  robots: { index: false },
};

export default function CartPage() {
  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Your bag</h1>
      <CartPageContents />
    </div>
  );
}
