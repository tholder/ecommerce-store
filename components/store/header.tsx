"use client";

import { AnimatePresence, motion } from "motion/react";
import { Menu, Moon, Search, ShoppingBag, Sun, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Header({ categories }: { categories: Category[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [scrolled, setScrolled] = React.useState(false);

  const lines = useCart((s) => s.lines);
  const hydrated = useCart((s) => s.hydrated);
  const openCart = useCart((s) => s.open);
  // Render 0 until the persisted cart has loaded, or SSR and client disagree.
  const itemCount = hydrated ? lines.reduce((n, l) => n + l.quantity, 0) : 0;

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu whenever the route changes.
  React.useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    router.push(`/search?q=${encodeURIComponent(q)}`);
    setSearchOpen(false);
    setQuery("");
  }

  return (
    <>
      <AnnouncementBar />

      <header
        className={cn(
          "bg-canvas/85 sticky top-0 z-50 backdrop-blur-xl transition-shadow duration-200",
          scrolled ? "border-line border-b shadow-soft" : "border-b border-transparent",
        )}
      >
        <div className="container-page">
          <div className="flex h-16 items-center gap-3">
            <button
              className="text-ink -ml-2 rounded-lg p-2 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="size-5" />
            </button>

            <Link href="/" className="mr-2 flex shrink-0 items-center gap-2">
              <Logo />
              <span className="text-[1.0625rem] font-semibold tracking-[-0.02em]">Aurora</span>
            </Link>

            <nav className="hidden items-center gap-0.5 lg:flex">
              <NavLink href="/products" active={pathname === "/products"}>
                Shop all
              </NavLink>
              {categories.slice(0, 6).map((c) => (
                <NavLink
                  key={c.slug}
                  href={`/collections/${c.slug}`}
                  active={pathname === `/collections/${c.slug}`}
                >
                  {c.name}
                </NavLink>
              ))}
              <NavLink href="/products?sale=1" active={false} tone="sale">
                Sale
              </NavLink>
            </nav>

            <div className="ml-auto flex items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Search products"
                onClick={() => setSearchOpen((v) => !v)}
              >
                <Search className="size-4.5" />
              </Button>

              <ThemeToggle />

              <Button
                variant="ghost"
                size="icon"
                onClick={openCart}
                aria-label={`Open bag, ${itemCount} item${itemCount === 1 ? "" : "s"}`}
                className="relative"
              >
                <ShoppingBag className="size-4.5" />
                <AnimatePresence>
                  {itemCount > 0 && (
                    <motion.span
                      key={itemCount}
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.4, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 500, damping: 25 }}
                      className="bg-accent tabular absolute -top-0.5 -right-0.5 flex min-w-4.5 items-center justify-center rounded-full px-1 text-[0.625rem] font-semibold text-white dark:text-canvas"
                    >
                      {itemCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </Button>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="border-line overflow-hidden border-t"
            >
              <form onSubmit={submitSearch} className="container-page py-3">
                <div className="relative">
                  <Search className="text-ink-3 pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
                  {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
                  <input
                    autoFocus
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search for boots, headphones, notebooks…"
                    aria-label="Search products"
                    className="border-line bg-surface focus:border-accent focus:ring-accent/12 h-11 w-full rounded-xl border pr-4 pl-10 text-sm focus:ring-4 focus:outline-none"
                  />
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <MobileMenu open={mobileOpen} onClose={() => setMobileOpen(false)} categories={categories} />
    </>
  );
}

function NavLink({
  href,
  active,
  tone,
  children,
}: {
  href: string;
  active: boolean;
  tone?: "sale";
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "rounded-lg px-3 py-2 text-[0.8125rem] font-medium transition-colors",
        active ? "text-ink bg-surface-2" : "text-ink-2 hover:text-ink hover:bg-surface-2",
        tone === "sale" && "text-sale hover:text-sale",
      )}
    >
      {children}
    </Link>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 28 28" className="text-accent size-6.5" aria-hidden>
      <circle cx="14" cy="14" r="12.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M14 4.5c5.25 0 9.5 4.25 9.5 9.5S19.25 23.5 14 23.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="14" cy="14" r="3" fill="currentColor" />
    </svg>
  );
}

function AnnouncementBar() {
  const messages = [
    "Free UK delivery over £75",
    "30-day returns, no questions",
    "Use code WELCOME10 for 10% off",
    "Carbon-neutral shipping on every order",
  ];
  return (
    <div className="bg-ink text-canvas overflow-hidden py-2 text-[0.6875rem] font-medium tracking-wide">
      <div className="animate-marquee flex w-max gap-12 whitespace-nowrap">
        {/* Duplicated so the -50% translate loops seamlessly. */}
        {[...messages, ...messages, ...messages, ...messages].map((m, i) => (
          <span key={i} className="inline-flex items-center gap-12">
            {m}
            <span className="opacity-40">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function ThemeToggle() {
  const [isDark, setIsDark] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("aurora-theme", next ? "dark" : "light");
    } catch {
      // Private browsing with storage disabled — the toggle still works for this page.
    }
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
    >
      {/* Render a stable icon until mounted so SSR and client markup match. */}
      {mounted && isDark ? <Sun className="size-4.5" /> : <Moon className="size-4.5" />}
    </Button>
  );
}

function MobileMenu({
  open,
  onClose,
  categories,
}: {
  open: boolean;
  onClose: () => void;
  categories: Category[];
}) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-100 lg:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/45"
            onClick={onClose}
          />
          <motion.nav
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 320 }}
            className="bg-canvas absolute inset-y-0 left-0 flex w-[min(20rem,85vw)] flex-col shadow-2xl"
          >
            <div className="border-line flex items-center justify-between border-b px-5 py-4">
              <span className="font-semibold">Menu</span>
              <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close menu">
                <X className="size-4" />
              </Button>
            </div>
            <div className="scroll-slim flex-1 overflow-y-auto p-3">
              <Link
                href="/products"
                className="hover:bg-surface-2 block rounded-lg px-3 py-2.5 text-sm font-medium"
              >
                Shop all
              </Link>
              <p className="text-ink-3 mt-4 mb-1 px-3 text-[0.6875rem] font-semibold tracking-[0.1em] uppercase">
                Collections
              </p>
              {categories.map((c) => (
                <Link
                  key={c.slug}
                  href={`/collections/${c.slug}`}
                  className="hover:bg-surface-2 block rounded-lg px-3 py-2.5 text-sm"
                >
                  {c.name}
                </Link>
              ))}
              <div className="border-line mt-4 border-t pt-3">
                <Link
                  href="/products?sale=1"
                  className="text-sale hover:bg-surface-2 block rounded-lg px-3 py-2.5 text-sm font-medium"
                >
                  Sale
                </Link>
                <Link
                  href="/admin"
                  className="text-ink-2 hover:bg-surface-2 block rounded-lg px-3 py-2.5 text-sm"
                >
                  Admin panel
                </Link>
              </div>
            </div>
          </motion.nav>
        </div>
      )}
    </AnimatePresence>
  );
}
