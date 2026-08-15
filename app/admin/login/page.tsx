import { ArrowLeft, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/admin/login-form";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false },
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const { isAdmin } = await getSession();
  if (isAdmin) redirect("/admin");

  return (
    <div className="bg-canvas flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="text-ink-3 hover:text-ink mb-8 inline-flex items-center gap-1.5 text-xs transition-colors"
        >
          <ArrowLeft className="size-3.5" /> Back to store
        </Link>

        <div className="bg-accent-soft text-accent-ink flex size-11 items-center justify-center rounded-xl">
          <Lock className="size-5" />
        </div>

        <h1 className="mt-5 text-2xl font-semibold tracking-tight">Admin sign in</h1>
        <p className="text-ink-2 mt-2 text-sm leading-relaxed">
          Manage products, review orders and import your catalogue.
        </p>

        <LoginForm redirectTo={next && next.startsWith("/admin") ? next : "/admin"} />
      </div>
    </div>
  );
}
