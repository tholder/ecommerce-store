"use client";

import { AlertCircle, Eye, EyeOff } from "lucide-react";
import * as React from "react";
import { useActionState } from "react";

import { login } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

export function LoginForm({ redirectTo }: { redirectTo: string }) {
  const [state, formAction, pending] = useActionState(login, {});
  const [visible, setVisible] = React.useState(false);

  return (
    <form action={formAction} className="mt-8 space-y-4">
      <input type="hidden" name="redirectTo" value={redirectTo} />

      <Field label="Password" htmlFor="password" required error={state?.error}>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="••••••••••"
            className="pr-10"
            aria-invalid={Boolean(state?.error)}
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="text-ink-3 hover:text-ink absolute top-1/2 right-3 -translate-y-1/2 transition-colors"
            aria-label={visible ? "Hide password" : "Show password"}
          >
            {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </Field>

      <Button type="submit" variant="primary" size="lg" className="w-full" loading={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>

      <div className="border-line bg-surface-2 text-ink-2 flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs leading-relaxed">
        <AlertCircle className="text-accent mt-px size-3.5 shrink-0" />
        <p>
          Demo password is <code className="text-ink font-mono font-semibold">aurora-admin</code>.
          Change it by setting <code className="font-mono">ADMIN_PASSWORD</code> in your Vercel
          environment variables.
        </p>
      </div>
    </form>
  );
}
