import * as React from "react";

import { cn } from "@/lib/utils";

/* These are presentational only — no event handlers — so they stay server
   components and can be rendered inside RSC pages without a client boundary. */

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "bg-surface border-line rounded-card border shadow-soft",
        className,
      )}
      {...props}
    />
  );
}

type BadgeTone = "neutral" | "accent" | "sale" | "success" | "warn" | "outline";

const BADGE_TONES: Record<BadgeTone, string> = {
  neutral: "bg-surface-2 text-ink-2 border-line",
  accent: "bg-accent-soft text-accent-ink border-transparent",
  sale: "bg-sale-soft text-sale border-transparent",
  success: "bg-success-soft text-success border-transparent",
  warn: "bg-warn-soft text-warn border-transparent",
  outline: "bg-transparent text-ink-2 border-line-strong",
};

export function Badge({
  className,
  tone = "neutral",
  ...props
}: React.ComponentProps<"span"> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.6875rem] font-medium tracking-wide",
        BADGE_TONES[tone],
        className,
      )}
      {...props}
    />
  );
}

export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("skeleton rounded-lg", className)} {...props} />;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="text-accent mb-2 text-xs font-semibold tracking-[0.14em] uppercase">
            {eyebrow}
          </p>
        )}
        <h2 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">{title}</h2>
        {description && <p className="text-ink-2 mt-2 text-sm leading-relaxed">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="border-line flex flex-col items-center justify-center rounded-card border border-dashed px-6 py-16 text-center">
      {icon && <div className="text-ink-3 mb-4">{icon}</div>}
      <h3 className="text-base font-semibold">{title}</h3>
      {description && (
        <p className="text-ink-2 mt-1.5 max-w-sm text-sm leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/** Star rating. Uses a clipped overlay so half-stars render precisely. */
export function Stars({
  rating,
  count,
  size = "sm",
  className,
}: {
  rating: number;
  count?: number;
  size?: "sm" | "md";
  className?: string;
}) {
  const dim = size === "sm" ? "size-3.5" : "size-4";
  const pct = `${(Math.max(0, Math.min(5, rating)) / 5) * 100}%`;

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <div className="relative inline-flex" aria-hidden>
        <div className="flex gap-px">
          {Array.from({ length: 5 }, (_, i) => (
            <Star key={i} className={cn(dim, "text-line-strong")} />
          ))}
        </div>
        <div className="absolute inset-0 overflow-hidden" style={{ width: pct }}>
          <div className="flex gap-px">
            {Array.from({ length: 5 }, (_, i) => (
              <Star key={i} className={cn(dim, "text-warn")} filled />
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">{rating.toFixed(1)} out of 5 stars</span>
      {count != null && (
        <span className="text-ink-3 tabular text-xs">
          {rating.toFixed(1)}
          <span className="mx-1">·</span>
          {count.toLocaleString("en-GB")}
        </span>
      )}
    </div>
  );
}

function Star({ className, filled }: { className?: string; filled?: boolean }) {
  return (
    <svg viewBox="0 0 20 20" className={cn("shrink-0", className)} fill="currentColor">
      <path
        d="M10 1.6l2.47 5.28 5.53.72-4.07 3.94 1.03 5.86L10 14.6l-4.96 2.8 1.03-5.86L2 7.6l5.53-.72L10 1.6z"
        opacity={filled ? 1 : 0.35}
      />
    </svg>
  );
}

export function Divider({ className }: { className?: string }) {
  return <hr className={cn("border-line border-t", className)} />;
}

/** Small labelled stat used across the admin dashboard. */
export function Stat({
  label,
  value,
  hint,
  icon,
  trend,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: React.ReactNode;
  trend?: { value: number; label?: string };
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-ink-2 text-xs font-medium tracking-wide uppercase">{label}</p>
        {icon && <span className="text-ink-3">{icon}</span>}
      </div>
      <p className="tabular mt-3 text-2xl font-semibold tracking-tight">{value}</p>
      <div className="mt-1.5 flex items-center gap-2">
        {trend && (
          <span
            className={cn(
              "tabular text-xs font-medium",
              trend.value >= 0 ? "text-success" : "text-sale",
            )}
          >
            {trend.value >= 0 ? "▲" : "▼"} {Math.abs(trend.value).toFixed(1)}%
          </span>
        )}
        {hint && <span className="text-ink-3 text-xs">{hint}</span>}
      </div>
    </Card>
  );
}
