import * as React from "react";

import { cn } from "@/lib/utils";

const CONTROL =
  "w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink " +
  "placeholder:text-ink-3 transition-colors " +
  "hover:border-line-strong focus:border-accent focus:outline-none " +
  "focus:ring-4 focus:ring-accent/12 disabled:opacity-60 disabled:cursor-not-allowed";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(CONTROL, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(CONTROL, "min-h-24 py-2.5 leading-relaxed", className)} {...props} />;
}

export function Select({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select className={cn(CONTROL, "h-10 appearance-none pr-9", className)} {...props}>
        {children}
      </select>
      <svg
        viewBox="0 0 20 20"
        className="text-ink-3 pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden
      >
        <path d="M6 8l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export function Field({
  label,
  hint,
  error,
  required,
  htmlFor,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="flex items-center gap-1 text-sm font-medium">
        {label}
        {required && (
          <span className="text-sale" aria-hidden>
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p className="text-sale text-xs">{error}</p>
      ) : hint ? (
        <p className="text-ink-3 text-xs leading-relaxed">{hint}</p>
      ) : null}
    </div>
  );
}

export function Checkbox({
  className,
  label,
  ...props
}: React.ComponentProps<"input"> & { label?: React.ReactNode }) {
  return (
    <label className="group flex cursor-pointer items-center gap-2.5 text-sm select-none">
      <input
        type="checkbox"
        className={cn(
          "border-line-strong text-accent accent-[var(--color-accent)] size-4 shrink-0 cursor-pointer rounded",
          className,
        )}
        {...props}
      />
      {label && <span className="text-ink-2 group-hover:text-ink transition-colors">{label}</span>}
    </label>
  );
}
