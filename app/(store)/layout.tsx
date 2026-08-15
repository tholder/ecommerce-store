import { Toaster } from "sonner";

import { CartDrawer } from "@/components/store/cart-drawer";
import { Footer } from "@/components/store/footer";
import { Header } from "@/components/store/header";
import { listCategories } from "@/lib/store";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const categories = await listCategories();

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="bg-ink text-canvas sr-only rounded-lg px-4 py-2 text-sm focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-200"
      >
        Skip to content
      </a>
      <Header categories={categories} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer categories={categories} />
      <CartDrawer />
      <Toaster
        position="bottom-right"
        toastOptions={{
          className: "!bg-[var(--color-surface)] !text-[var(--color-ink)] !border-[var(--color-line)]",
        }}
      />
    </div>
  );
}
