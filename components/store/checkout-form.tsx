"use client";

import { CreditCard, Lock, ShoppingBag } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { placeOrder } from "@/app/actions/orders";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { Badge, Card, EmptyState, Skeleton } from "@/components/ui/primitives";
import { computeTotals, lineKey, useCart } from "@/lib/cart";
import { cn, formatPrice } from "@/lib/utils";

const COUNTRIES = [
  "United Kingdom",
  "Ireland",
  "France",
  "Germany",
  "Netherlands",
  "Spain",
  "Portugal",
  "Denmark",
  "Sweden",
];

/* ── Card field helpers ───────────────────────────────────────────────────────
   These validate *format only*, in the browser. Nothing here is transmitted:
   the demo takes no payment, so the card fields never reach the server action.
   Wiring in Stripe would mean replacing this block with Stripe Elements, which
   keeps the PAN inside their iframe and out of this codebase entirely.        */

function formatCardNumber(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 19);
  // Amex is 4-6-5; everything else groups in fours.
  if (/^3[47]/.test(digits)) {
    return [digits.slice(0, 4), digits.slice(4, 10), digits.slice(10, 15)]
      .filter(Boolean)
      .join(" ");
  }
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

function formatExpiry(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length < 3) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/** Standard Luhn checksum — catches typos before a real gateway would. */
function luhnValid(cardNumber: string): boolean {
  const digits = cardNumber.replace(/\D/g, "");
  if (digits.length < 13) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

function cardBrand(cardNumber: string): string | null {
  const d = cardNumber.replace(/\D/g, "");
  if (/^4/.test(d)) return "Visa";
  if (/^5[1-5]/.test(d) || /^2[2-7]/.test(d)) return "Mastercard";
  if (/^3[47]/.test(d)) return "Amex";
  if (/^6(?:011|5)/.test(d)) return "Discover";
  return null;
}

function expiryValid(expiry: string): boolean {
  const match = /^(\d{2})\/(\d{2})$/.exec(expiry);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const endOfMonth = new Date(year, month, 0, 23, 59, 59);
  return endOfMonth >= now;
}

export function CheckoutForm() {
  const router = useRouter();
  const { lines, hydrated, discountCode, clear } = useCart();
  const totals = computeTotals(lines, discountCode);

  const [submitting, setSubmitting] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [form, setForm] = React.useState({
    name: "",
    email: "",
    line1: "",
    line2: "",
    city: "",
    postcode: "",
    country: "United Kingdom",
  });
  const [card, setCard] = React.useState({ number: "", expiry: "", cvc: "", name: "" });

  const brand = cardBrand(card.number);

  function clearError(key: string) {
    setErrors((e) => {
      if (!e[key]) return e;
      const { [key]: _removed, ...rest } = e;
      return rest;
    });
  }

  function update(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    clearError(key);
  }

  /** Card fields clear their own error as soon as the shopper starts fixing it. */
  function updateCard(key: keyof typeof card, value: string, errorKey: string) {
    setCard((c) => ({ ...c, [key]: value }));
    clearError(errorKey);
  }

  function validateCard(): Record<string, string> {
    const next: Record<string, string> = {};
    if (!luhnValid(card.number)) next.cardNumber = "Please check the card number";
    if (!expiryValid(card.expiry)) next.cardExpiry = "Enter a valid future expiry (MM/YY)";
    const cvcLength = brand === "Amex" ? 4 : 3;
    if (card.cvc.replace(/\D/g, "").length !== cvcLength) {
      next.cardCvc = `Security code must be ${cvcLength} digits`;
    }
    if (card.name.trim().length < 2) next.cardName = "Enter the name on the card";
    return next;
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting) return;

    const cardErrors = validateCard();
    if (Object.keys(cardErrors).length) {
      setErrors(cardErrors);
      toast.error("Please check your card details");
      document.getElementById("payment-section")?.scrollIntoView({ behavior: "smooth" });
      return;
    }

    setSubmitting(true);
    setErrors({});

    // Note what is NOT sent: no card number, expiry or CVC leaves the browser.
    const result = await placeOrder({
      ...form,
      discountCode,
      lines: lines.map((l) => ({
        productId: l.productId,
        quantity: l.quantity,
        color: l.variant.color,
        size: l.variant.size,
      })),
    });

    if (!result.ok) {
      setSubmitting(false);
      setErrors(result.fieldErrors ?? {});
      toast.error(result.error);
      return;
    }

    clear();
    router.push(`/checkout/success?order=${encodeURIComponent(result.orderNumber)}`);
  }

  if (!hydrated) {
    return (
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="mt-10">
        <EmptyState
          icon={<ShoppingBag className="size-8" />}
          title="There's nothing to check out"
          description="Add something to your bag first, then come back here to complete the order."
          action={
            <ButtonLink href="/products" variant="primary">
              Browse products
            </ButtonLink>
          }
        />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 grid items-start gap-10 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-8">
        <section>
          <SectionTitle step={1} title="Contact details" />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Full name" required htmlFor="name" error={errors.name}>
              <Input
                id="name"
                name="name"
                autoComplete="name"
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="Alex Whitfield"
                aria-invalid={Boolean(errors.name)}
              />
            </Field>
            <Field label="Email address" required htmlFor="email" error={errors.email}>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                placeholder="alex@example.com"
                aria-invalid={Boolean(errors.email)}
              />
            </Field>
          </div>
        </section>

        <section>
          <SectionTitle step={2} title="Delivery address" />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field
              label="Address line 1"
              required
              htmlFor="line1"
              error={errors.line1}
              className="sm:col-span-2"
            >
              <Input
                id="line1"
                name="line1"
                autoComplete="address-line1"
                value={form.line1}
                onChange={(e) => update("line1", e.target.value)}
                placeholder="42 Ashgrove Terrace"
                aria-invalid={Boolean(errors.line1)}
              />
            </Field>
            <Field label="Address line 2" htmlFor="line2" className="sm:col-span-2">
              <Input
                id="line2"
                name="line2"
                autoComplete="address-line2"
                value={form.line2}
                onChange={(e) => update("line2", e.target.value)}
                placeholder="Flat 3 (optional)"
              />
            </Field>
            <Field label="Town or city" required htmlFor="city" error={errors.city}>
              <Input
                id="city"
                name="city"
                autoComplete="address-level2"
                value={form.city}
                onChange={(e) => update("city", e.target.value)}
                placeholder="Bristol"
                aria-invalid={Boolean(errors.city)}
              />
            </Field>
            <Field label="Postcode" required htmlFor="postcode" error={errors.postcode}>
              <Input
                id="postcode"
                name="postcode"
                autoComplete="postal-code"
                value={form.postcode}
                onChange={(e) => update("postcode", e.target.value)}
                placeholder="BS1 5TR"
                className="uppercase"
                aria-invalid={Boolean(errors.postcode)}
              />
            </Field>
            <Field label="Country" htmlFor="country" className="sm:col-span-2">
              <Select
                id="country"
                name="country"
                autoComplete="country-name"
                value={form.country}
                onChange={(e) => update("country", e.target.value)}
              >
                {COUNTRIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </Field>
          </div>
        </section>

        <section id="payment-section">
          <SectionTitle step={3} title="Payment" />

          <div className="border-warn/40 bg-warn-soft text-warn mt-4 flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs leading-relaxed">
            <Lock className="mt-px size-3.5 shrink-0" />
            <p>
              <strong className="font-semibold">Demo checkout — no payment is taken.</strong> These
              fields validate formatting only and are never sent to the server or stored anywhere.
              Use a test number like <code className="font-mono">4242 4242 4242 4242</code>.
            </p>
          </div>

          <Card className="mt-4 p-5">
            <div className="grid gap-4">
              <Field label="Name on card" required htmlFor="card-name" error={errors.cardName}>
                <Input
                  id="card-name"
                  value={card.name}
                  onChange={(e) => updateCard("name", e.target.value, "cardName")}
                  placeholder="A WHITFIELD"
                  autoComplete="off"
                  aria-invalid={Boolean(errors.cardName)}
                />
              </Field>

              <Field label="Card number" required htmlFor="card-number" error={errors.cardNumber}>
                <div className="relative">
                  <CreditCard className="text-ink-3 pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
                  <Input
                    id="card-number"
                    inputMode="numeric"
                    autoComplete="off"
                    value={card.number}
                    onChange={(e) =>
                      updateCard("number", formatCardNumber(e.target.value), "cardNumber")
                    }
                    placeholder="4242 4242 4242 4242"
                    className="tabular pl-10"
                    aria-invalid={Boolean(errors.cardNumber)}
                  />
                  {brand && (
                    <Badge tone="neutral" className="absolute top-1/2 right-3 -translate-y-1/2">
                      {brand}
                    </Badge>
                  )}
                </div>
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Expiry" required htmlFor="card-expiry" error={errors.cardExpiry}>
                  <Input
                    id="card-expiry"
                    inputMode="numeric"
                    autoComplete="off"
                    value={card.expiry}
                    onChange={(e) =>
                      updateCard("expiry", formatExpiry(e.target.value), "cardExpiry")
                    }
                    placeholder="MM/YY"
                    className="tabular"
                    aria-invalid={Boolean(errors.cardExpiry)}
                  />
                </Field>
                <Field
                  label="Security code"
                  required
                  htmlFor="card-cvc"
                  error={errors.cardCvc}
                  hint={brand === "Amex" ? "4 digits, front of card" : "3 digits, back of card"}
                >
                  <Input
                    id="card-cvc"
                    inputMode="numeric"
                    autoComplete="off"
                    value={card.cvc}
                    onChange={(e) =>
                      updateCard("cvc", e.target.value.replace(/\D/g, "").slice(0, 4), "cardCvc")
                    }
                    placeholder="123"
                    className="tabular"
                    aria-invalid={Boolean(errors.cardCvc)}
                  />
                </Field>
              </div>
            </div>
          </Card>
        </section>
      </div>

      <Card className="sticky top-24 p-5">
        <h2 className="font-semibold">Order summary</h2>

        <ul className="scroll-slim mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
          {lines.map((line) => (
            <li key={lineKey(line.productId, line.variant)} className="flex gap-3">
              <div className="bg-surface-2 border-line relative size-14 shrink-0 overflow-hidden rounded-lg border">
                <Image src={line.image} alt="" fill sizes="56px" className="object-cover" />
                <span className="bg-ink text-canvas tabular absolute -top-1 -right-1 flex size-4.5 items-center justify-center rounded-full text-[0.625rem] font-semibold">
                  {line.quantity}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium">{line.name}</p>
                <p className="text-ink-3 text-[0.6875rem]">
                  {[line.variant.color, line.variant.size].filter(Boolean).join(" · ")}
                </p>
              </div>
              <p className="tabular text-xs font-medium">
                {formatPrice(line.price * line.quantity)}
              </p>
            </li>
          ))}
        </ul>

        <dl className="tabular border-line mt-4 space-y-2 border-t pt-4 text-sm">
          <Row label="Subtotal" value={formatPrice(totals.subtotal)} />
          {totals.discount > 0 && (
            <Row
              label={`Discount (${discountCode})`}
              value={`−${formatPrice(totals.discount)}`}
              tone="sale"
            />
          )}
          <Row
            label="Delivery"
            value={totals.shipping === 0 ? "Free" : formatPrice(totals.shipping)}
          />
          <Row label="VAT (20%)" value={formatPrice(totals.tax)} />
          <div className="border-line mt-3 flex items-baseline justify-between border-t pt-3">
            <dt className="font-semibold">Total</dt>
            <dd className="text-lg font-semibold">{formatPrice(totals.total)}</dd>
          </div>
        </dl>

        <Button
          type="submit"
          variant="accent"
          size="lg"
          className="mt-5 w-full"
          loading={submitting}
          data-testid="place-order"
        >
          {submitting ? "Placing order…" : `Place order · ${formatPrice(totals.total)}`}
        </Button>

        <p className="text-ink-3 mt-3 flex items-center justify-center gap-1.5 text-[0.6875rem]">
          <Lock className="size-3" /> Demo only — no card is charged
        </p>
      </Card>
    </form>
  );
}

function SectionTitle({ step, title }: { step: number; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="bg-ink text-canvas tabular flex size-6 items-center justify-center rounded-full text-xs font-semibold">
        {step}
      </span>
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
    </div>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: "sale" }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-ink-2">{label}</dt>
      <dd className={cn(tone === "sale" && "text-sale")}>{value}</dd>
    </div>
  );
}
