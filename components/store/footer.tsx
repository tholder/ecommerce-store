import Link from "next/link";

import type { Category } from "@/lib/types";

const HELP_LINKS = [
  ["Delivery & returns", "/products"],
  ["Size guide", "/products"],
  ["Track an order", "/products"],
  ["Contact us", "/products"],
];

const COMPANY_LINKS = [
  ["Our materials", "/products"],
  ["Repairs programme", "/products"],
  ["Sustainability", "/products"],
  ["Admin panel", "/admin"],
];

export function Footer({ categories }: { categories: Category[] }) {
  return (
    <footer className="border-line bg-surface mt-24 border-t">
      <div className="container-page py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <p className="text-lg font-semibold tracking-tight">Aurora</p>
            <p className="text-ink-2 mt-3 max-w-sm text-sm leading-relaxed">
              We make a small number of things and try to make them properly. Everything here is
              designed to be repaired rather than replaced.
            </p>
            <form className="mt-6 flex max-w-sm gap-2">
              <input
                type="email"
                required
                placeholder="you@example.com"
                aria-label="Email address for newsletter"
                className="border-line bg-canvas focus:border-accent focus:ring-accent/12 h-10 flex-1 rounded-xl border px-3.5 text-sm focus:ring-4 focus:outline-none"
              />
              <button
                type="submit"
                className="bg-ink text-canvas hover:bg-ink-2 h-10 rounded-xl px-4 text-sm font-medium transition-colors"
              >
                Subscribe
              </button>
            </form>
            <p className="text-ink-3 mt-2 text-xs">
              Occasional emails. No dark patterns, unsubscribe in one click.
            </p>
          </div>

          <FooterColumn
            title="Shop"
            links={categories.slice(0, 5).map((c) => [c.name, `/collections/${c.slug}`])}
          />
          <FooterColumn title="Help" links={HELP_LINKS} />
          <FooterColumn title="Company" links={COMPANY_LINKS} />
        </div>

        <div className="border-line text-ink-3 mt-12 flex flex-col gap-3 border-t pt-6 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Aurora Supply Co. A demo storefront.</p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>Prices include VAT</span>
            <span aria-hidden>·</span>
            <span>Product imagery from Picsum</span>
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: (string[] | readonly string[])[] }) {
  return (
    <div>
      <p className="text-[0.6875rem] font-semibold tracking-[0.1em] uppercase">{title}</p>
      <ul className="mt-4 space-y-2.5">
        {links.map(([label, href]) => (
          <li key={label}>
            <Link href={href} className="text-ink-2 hover:text-accent text-sm transition-colors">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
