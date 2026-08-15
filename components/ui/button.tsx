"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "accent";
type Size = "sm" | "md" | "lg" | "icon" | "icon-sm";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-ink text-canvas hover:bg-ink-2 shadow-soft",
  accent: "bg-accent text-white dark:text-canvas hover:bg-accent-hover shadow-soft",
  secondary: "bg-surface-2 text-ink border border-line hover:border-line-strong",
  outline: "border border-line-strong text-ink hover:bg-surface-2 bg-transparent",
  ghost: "text-ink-2 hover:bg-surface-2 hover:text-ink",
  danger: "bg-sale text-white hover:brightness-110 shadow-soft",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-[0.8125rem] gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-xl",
  lg: "h-12 px-6 text-[0.9375rem] gap-2 rounded-xl",
  icon: "size-10 rounded-xl justify-center",
  "icon-sm": "size-8 rounded-lg justify-center",
};

const BASE =
  "inline-flex items-center justify-center font-medium transition-all duration-150 " +
  "disabled:opacity-50 disabled:pointer-events-none select-none whitespace-nowrap " +
  "active:scale-[0.98] cursor-pointer";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", size = "md", loading, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(BASE, VARIANTS[variant], SIZES[size], className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
});

export interface ButtonLinkProps extends React.ComponentProps<typeof Link> {
  variant?: Variant;
  size?: Size;
}

export function ButtonLink({
  className,
  variant = "primary",
  size = "md",
  ...props
}: ButtonLinkProps) {
  return <Link className={cn(BASE, VARIANTS[variant], SIZES[size], className)} {...props} />;
}
