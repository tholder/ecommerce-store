"use client";

import {
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  Receipt,
  Sun,
  Upload,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";

import { logout } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Dashboard lives at /admin, so it must match exactly or it's always active. */
  exact?: boolean;
}

const NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/orders", label: "Orders", icon: Receipt },
  { href: "/admin/import", label: "Import CSV", icon: Upload },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => setMobileOpen(false), [pathname]);

  return (
    <div className="bg-canvas min-h-screen lg:grid lg:grid-cols-[15rem_1fr]">
      <Sidebar pathname={pathname} className="hidden lg:flex" />

      {mobileOpen && (
        <div className="fixed inset-0 z-100 lg:hidden">
          <div className="absolute inset-0 bg-black/45" onClick={() => setMobileOpen(false)} />
          <Sidebar pathname={pathname} className="absolute inset-y-0 left-0 w-64 shadow-2xl" />
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <header className="border-line bg-canvas/85 sticky top-0 z-40 flex h-14 items-center gap-3 border-b px-4 backdrop-blur-xl lg:px-6">
          <button
            onClick={() => setMobileOpen(true)}
            className="text-ink -ml-1 rounded-lg p-1.5 lg:hidden"
            aria-label="Open admin menu"
          >
            <Menu className="size-5" />
          </button>

          <p className="text-sm font-semibold">
            {NAV.find((n) => (n.exact ? pathname === n.href : pathname.startsWith(n.href)))?.label ??
              "Admin"}
          </p>

          <div className="ml-auto flex items-center gap-1">
            <AdminThemeToggle />
            <Link
              href="/"
              target="_blank"
              className="text-ink-2 hover:text-ink hover:bg-surface-2 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors"
            >
              View store <ExternalLink className="size-3" />
            </Link>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}

function Sidebar({ pathname, className }: { pathname: string; className?: string }) {
  return (
    <aside
      className={cn(
        "bg-surface border-line flex h-screen flex-col border-r lg:sticky lg:top-0",
        className,
      )}
    >
      <div className="border-line flex h-14 shrink-0 items-center gap-2 border-b px-5">
        <svg viewBox="0 0 28 28" className="text-accent size-5.5" aria-hidden>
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
        <span className="text-sm font-semibold tracking-tight">Aurora Admin</span>
      </div>

      <nav className="flex-1 space-y-0.5 p-3">
        {NAV.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-accent-soft text-accent-ink font-medium"
                  : "text-ink-2 hover:bg-surface-2 hover:text-ink",
              )}
            >
              <item.icon className="size-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-line space-y-3 border-t p-3">
        <div className="bg-warn-soft text-warn rounded-lg px-3 py-2.5 text-[0.6875rem] leading-relaxed">
          <strong className="font-semibold">Demo data.</strong> Changes live in the server's memory
          and reset when the instance recycles.
        </div>
        <form action={logout}>
          <Button type="submit" variant="ghost" size="sm" className="w-full justify-start">
            <LogOut className="size-4" /> Sign out
          </Button>
        </form>
      </div>
    </aside>
  );
}

function AdminThemeToggle() {
  const [isDark, setIsDark] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Toggle theme"
      onClick={() => {
        const next = !isDark;
        setIsDark(next);
        document.documentElement.classList.toggle("dark", next);
        try {
          localStorage.setItem("aurora-theme", next ? "dark" : "light");
        } catch {
          // Storage unavailable — the class toggle still applies for this page.
        }
      }}
    >
      {mounted && isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </Button>
  );
}
