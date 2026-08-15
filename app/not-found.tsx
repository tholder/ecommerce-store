import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="text-accent text-xs font-semibold tracking-[0.14em] uppercase">404</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
        We couldn't find that page
      </h1>
      <p className="text-ink-2 mt-3 max-w-md text-sm leading-relaxed">
        The link may be out of date, or the product might have been archived. Try the full catalogue
        instead.
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          href="/products"
          className="bg-ink text-canvas hover:bg-ink-2 rounded-xl px-5 py-2.5 text-sm font-medium transition-colors"
        >
          Shop all products
        </Link>
        <Link
          href="/"
          className="border-line-strong hover:bg-surface-2 rounded-xl border px-5 py-2.5 text-sm font-medium transition-colors"
        >
          Back home
        </Link>
      </div>
    </div>
  );
}
