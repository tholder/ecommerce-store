import { Toaster } from "sonner";

import { AdminShell } from "@/components/admin/shell";
import { requireAdmin } from "@/lib/auth";

export const metadata = {
  title: { default: "Admin", template: "%s · Aurora Admin" },
  robots: { index: false, follow: false },
};

/**
 * The auth gate for everything under /admin except the login page (which lives
 * in the sibling `login/` segment, outside this route group). Mutating server
 * actions re-check the session independently.
 */
export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();

  return (
    <>
      <AdminShell>{children}</AdminShell>
      <Toaster
        position="bottom-right"
        toastOptions={{
          className:
            "!bg-[var(--color-surface)] !text-[var(--color-ink)] !border-[var(--color-line)]",
        }}
      />
    </>
  );
}
