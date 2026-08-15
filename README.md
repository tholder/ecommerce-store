# Aurora Commerce

A complete, deployable ecommerce platform — customer storefront, admin panel, and a genuinely forgiving CSV product importer. Built with Next.js 16, React 19 and Tailwind CSS v4. No database required.

![Next.js](https://img.shields.io/badge/Next.js-16.3-000) ![React](https://img.shields.io/badge/React-19.2-087ea4) ![Tailwind](https://img.shields.io/badge/Tailwind-v4-06b6d4) ![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6) ![License](https://img.shields.io/badge/license-MIT-black)

![Aurora homepage](screenshots/01-homepage.png)

---

## Table of contents

- [Deploy to Vercel](#deploy-to-vercel)
- [Run locally](#run-locally)
- [Screenshots](#screenshots)
- [Storefront](#storefront)
- [Admin panel](#admin-panel)
- [CSV import](#csv-import)
- [The data layer](#the-data-layer)
- [Connecting a real database](#connecting-a-real-database)
- [Authentication](#authentication)
- [Payments](#payments)
- [Security notes](#security-notes)
- [Design system](#design-system)
- [Project structure](#project-structure)
- [Configuration reference](#configuration-reference)
- [Extending it](#extending-it)
- [Known limitations](#known-limitations)

---

## Deploy to Vercel

```bash
npx vercel
```

That's the whole deployment. No build configuration, no database to provision, no external services to sign up for.

Then set these in **Project Settings → Environment Variables**:

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `ADMIN_PASSWORD` | Strongly recommended | `aurora-admin` | Password for `/admin`. Change this before sharing the URL. |
| `ADMIN_SESSION_SECRET` | Strongly recommended | dev fallback | HMAC key signing the admin session cookie. Must be ≥16 characters. |
| `NEXT_PUBLIC_SITE_URL` | Optional | auto-detected | Absolute base for Open Graph tags, canonical links and `sitemap.xml`. Only needed for a custom domain. |

Generate a secret with:

```bash
openssl rand -base64 32
```

If `ADMIN_SESSION_SECRET` is unset the app still boots (so a fresh deploy is never broken) but logs a warning on the server and falls back to a well-known development key — fine for a demo, not for anything real.

**You can skip `NEXT_PUBLIC_SITE_URL` entirely.** [lib/site.ts](lib/site.ts) resolves the base URL in this order, and never throws whatever it's given:

1. `NEXT_PUBLIC_SITE_URL` — your custom domain
2. `VERCEL_PROJECT_PRODUCTION_URL` — set automatically by Vercel
3. `VERCEL_URL` — the per-deployment preview domain
4. `http://localhost:3000`

Bare hostnames are accepted (`my-shop.com` → `https://my-shop.com`), and blank, whitespace-only or malformed values fall through to the next option rather than failing the build.

## Run locally

```bash
npm install
npm run dev
```

| URL | What |
| --- | --- |
| http://localhost:3000 | Storefront |
| http://localhost:3000/admin | Admin panel — password `aurora-admin` |

### Scripts

```bash
npm run dev        # Dev server (Turbopack)
npm run build      # Production build
npm run start      # Serve the production build
npm run typecheck  # tsc --noEmit
```

---

## Screenshots

| | |
| --- | --- |
| **Catalogue with faceted filters**<br>![](screenshots/02-catalogue-filters.png) | **Product detail**<br>![](screenshots/04-product-detail.png) |
| **Cart drawer**<br>![](screenshots/05-cart-drawer.png) | **Checkout**<br>![](screenshots/07-checkout.png) |
| **Admin dashboard**<br>![](screenshots/14-admin-dashboard.png) | **Admin products**<br>![](screenshots/15-admin-products.png) |
| **CSV import dry run**<br>![](screenshots/19-admin-import-preview.png) | **Dark mode**<br>![](screenshots/10-dark-mode.png) |

---

## Storefront

### Homepage (`/`)

Hero with a featured product, three value propositions, eight category tiles with live product counts, an editors' picks grid, a sale block showing the four steepest discounts, and new arrivals.

### Catalogue (`/products`)

The main browsing surface, with faceted filtering across six dimensions:

| Facet | Behaviour |
| --- | --- |
| **Type** (subcategory) | Single-select chips with counts |
| **Price** | Min/max in pounds, with the true range shown as a hint |
| **Brand** | Multi-select checkboxes, collapsed after 6 with a "show more" |
| **Tags** | Multi-select — `new-in`, `bestseller`, `limited`, `sustainable`… |
| **Rating** | 4.5★ / 4★ / 3.5★ and up |
| **Availability** | In stock only, on sale |

Plus six sort orders (featured, newest, price ↑/↓, top rated, A–Z) and pagination.

**Every filter lives in the URL.** `?brand=Corso,Vellum&min=100&sale=1&sort=price-asc` is a shareable, bookmarkable link that renders on the server. Applied filters appear as individually removable chips with a "clear all" that preserves your search term and sort.

**Facet counts are computed against the current result set**, excluding the facet being counted — so the sidebar never offers you a filter that would return zero results.

### Collections (`/collections/[slug]`)

Eight category landing pages with a full-bleed hero, breadcrumbs, and the same faceted grid scoped to that category. Statically generated via `generateStaticParams`.

### Product detail (`/products/[slug]`)

- Image gallery with thumbnail rail and animated crossfade
- Colour swatches (mapped to real hex values) and size selector
- Quantity stepper clamped to available stock
- Live stock states: in stock / low stock (<10, amber) / sold out
- Accordion for description, specification table, and delivery & returns
- Related products, scored by shared category, subcategory, brand, tags and price proximity
- `Product` JSON-LD with `AggregateRating` and `Offer` for rich search results

### Search (`/search?q=…`)

Multi-term AND matching across name, brand, category, subcategory, SKU and tags. Every term must appear somewhere, so "leather boot" narrows rather than widens.

### Cart

Two surfaces sharing one Zustand store, persisted to `localStorage`:

- **Slide-over drawer** — opens automatically on add, with a free-delivery progress bar
- **Full cart page** (`/cart`) — line editing, order summary, discount entry

Cart lines are keyed by product **and variant**, so the same shoe in two sizes stacks as two lines. Quantities are clamped to stock. Components gate rendering on a `hydrated` flag so the server-rendered empty cart never flashes over your real one.

**Discount codes:** `WELCOME10` (10%), `AURORA15` (15%), `FREESHIP` (free delivery).

**Pricing rules:** free UK delivery over £75, otherwise £4.95. VAT at 20% applied after discount. All money is handled in integer pence — no floating-point drift.

### Checkout (`/checkout`)

Three numbered steps — contact, delivery address, payment — with a sticky order summary.

Card fields validate in the browser: **Luhn checksum**, expiry must parse as `MM/YY` and be in the future, CVC length by brand (4 for Amex, 3 otherwise), and live brand detection from the IIN (Visa, Mastercard, Amex, Discover). Card number input auto-formats, including Amex's 4-6-5 grouping. Errors clear as you fix each field.

> **No payment is taken and no card data is transmitted.** The card fields are deliberately excluded from the server action payload. See [Payments](#payments).

On submit, the order is created server-side and you land on a confirmation page with the order number, itemised totals and delivery address.

### Everywhere

- **Light/dark theme** with a blocking inline script so there's no flash of the wrong theme on load; respects the OS preference until you override it
- **Responsive** from 375px up, with a slide-up filter sheet and drawer navigation on mobile
- **Accessible** — skip link, semantic landmarks, labelled controls, visible focus rings, `aria-live` toasts, full keyboard operation, and `prefers-reduced-motion` honoured throughout

---

## Admin panel

Everything under `/admin` is behind a password. The nav has four sections.

### Dashboard (`/admin`)

- **Four stat tiles** — revenue (with a 7-day-over-7-day trend), orders and units sold, average order value, inventory value
- **Revenue chart** — 30 days, zero-filled so there are no gaps, cancelled orders excluded
- **Revenue by category** — horizontal bars, one colour per category
- **Low-stock alert banner** — appears when anything is out of stock or below 10 units, linking to the inventory sorted by stock ascending
- **Best sellers** — top 5 by units sold
- **Recent orders** — latest 6 with status badges

### Products (`/admin/products`)

A hand-built data grid (no table library) with:

- Search across name, SKU, brand, subcategory and tags
- Category and status filters
- Sortable columns — name, category, price, stock, rating, status
- Multi-select with a bulk action bar: **publish**, **move to draft**, **archive**, **delete**
- Stock coloured by urgency — red at zero, amber below 10
- Per-row quick actions: view on the storefront, copy SKU, edit
- **Export** — downloads the whole catalogue as CSV
- Pagination at 15 rows per page

### Product editor (`/admin/products/[id]` and `/new`)

Full create/edit form covering every field: name, brand, slug, tagline, description, price, compare-at price, stock, SKU, rating, review count, status, category, subcategory, featured flag, colours, sizes, tags, and images.

Image URLs are entered one per line with **live thumbnail previews**. Leave it blank and the product gets deterministic Picsum placeholders derived from its slug, so nothing ever renders a broken image. Slugs are auto-generated from brand + name and de-duplicated on save.

### Orders (`/admin/orders`)

Searchable by order number, customer name or email; filterable by status. Click any row to expand an itemised breakdown with variants, discount, VAT and the delivery address. Status is changeable inline via a dropdown — pending, paid, fulfilled, cancelled, refunded — and the revenue figure in the toolbar reflects the current filter.

---

## CSV import

The feature this project was built around. `/admin/import`.

### It accepts the messy files you actually have

**Fuzzy header matching.** Around 60 column aliases are recognised. Capitalisation, spaces, underscores and punctuation are ignored, so `Product Title`, `product_name`, `PRODUCT NAME` and `title` all resolve to `name`.

| Field | Required | Also accepted as |
| --- | --- | --- |
| `name` | **Yes** | title, product_name, product |
| `price` | **Yes** | selling_price, unit_price, variant_price, amount |
| `sku` | No | sku_code, item_number, part_number, code |
| `description` | No | body, body_html, details, long_description |
| `compare_at_price` | No | rrp, was_price, msrp, list_price, original_price |
| `category` | No | product_type, type, department, collection |
| `subcategory` | No | sub_type, group |
| `brand` | No | vendor, manufacturer, supplier, make |
| `stock` | No | quantity, qty, inventory, on_hand, stock_level |
| `images` | No | image, image_url, image_src, photo |
| `tags` | No | labels, keywords |
| `colors` | No | colours, colour, option1_value |
| `sizes` | No | size, option2_value |
| `status` | No | published, active, state, visibility |
| `featured` | No | is_featured, highlight, promoted |
| `slug` | No | handle, url_key, permalink |
| `rating`, `review_count` | No | stars, average_rating, reviews |

**Forgiving value parsing.** Prices may carry currency symbols and either decimal convention — `£145.00`, `145`, `145,00` all work. Booleans accept `TRUE`/`yes`/`y`/`1`/`active`/`published`. Lists split on `|`, `;` or `,`. Entirely blank rows are skipped silently rather than generating ten errors each.

### It never writes anything you haven't seen

Every upload runs as a **dry run first**. You get:

- **Counts** — will create / will update / will skip / issues
- **The resolved column mapping**, rendered as `your header → our field` chips, plus a list of columns being ignored
- **Per-row issues** separated into errors (row is skipped) and warnings (row imports anyway) — with row numbers matching your spreadsheet, since the header is row 1
- **A preview table** of the first 12 products exactly as they will be saved

Only then does the Import button commit. The dry run and the commit share a single code path, so the preview cannot drift from what actually gets written.

### It's safe to re-run

Rows are matched against the existing catalogue by **SKU** or **URL slug** (your choice, switchable in the UI without re-uploading). A second import of the same file updates in place rather than creating duplicates — the counts flip from "9 create" to "9 update", which you can see before committing.

### It round-trips

The **Export** button on the products page emits a CSV the importer accepts. Export → edit in Excel or Sheets → re-import updates your catalogue in place.

### Try it

`sample-products.csv` in the repo is a deliberately awkward example: Shopify-style headers (`Body (HTML)`, `Inventory Quantity`, `Variant Price`), `£` symbols in prices, pipe-separated image and variant lists, mixed boolean spellings — plus two invalid rows (an unparseable price and a missing name) so you can watch the validation work.

---

## The data layer

There's no database, by design. `lib/store.ts` is a process-local in-memory store, seeded from generated data in `lib/data/`:

- **123 products** (118 active, the rest drafts) across 8 categories, with brands, colourways, sizes, ratings, tags and stock levels
- **240 orders** distributed over the last 90 days, weighted toward recent dates so the dashboard charts trend realistically
- Imagery from [Picsum](https://picsum.photos), seeded per-slug so every product has a stable, distinct photo

Everything comes from a fixed-seed PRNG (`mulberry32`) rather than `Math.random()`, so the catalogue is byte-identical on the server and the client. That keeps hydration clean and makes the whole demo reproducible.

### What this means on Vercel

Each serverless instance holds **its own copy**. Admin edits, CSV imports and new orders are immediately visible on the instance that handled them, and are lost when that instance recycles or a new deploy goes out. The admin sidebar says so plainly rather than pretending otherwise.

This is the expected behaviour for a database-free demo — and it's honest about it. If you import products, then redeploy, the imports are gone.

## Connecting a real database

Every read and write in the entire application goes through `lib/store.ts` and nothing else. No component, page or action touches storage directly.

The functions are **already `async` and every caller already `await`s them**, so wiring up a real database means replacing function bodies, not changing call sites:

```ts
// Before — in-memory
export async function getProductBySlug(slug: string): Promise<Product | null> {
  const found = [...db().products.values()].find((p) => p.slug === slug);
  return found ? clone(found) : null;
}

// After — Prisma. Nothing else in the app changes.
export async function getProductBySlug(slug: string): Promise<Product | null> {
  return prisma.product.findUnique({ where: { slug } });
}
```

The surface you'd implement is roughly 20 functions: product reads (`listProducts`, `getProductBySlug`, `getFacets`, `getRelatedProducts`…), product writes (`upsertProduct`, `deleteProducts`, `setProductsStatus`), orders (`listOrders`, `createOrder`, `updateOrderStatus`) and `getDashboardStats`.

Vercel Postgres, Neon, PlanetScale, Turso and Supabase all work without changing anything else about the deployment.

## Authentication

Deliberately minimal: one shared password, one HMAC-signed cookie, no user table (there's nowhere to put one).

- Sessions are signed with HMAC-SHA-256 via Web Crypto, carry a 12-hour expiry, and are compared in length-safe constant time
- The cookie is `httpOnly`, `sameSite=lax`, and `secure` in production
- Auth is enforced in the protected route group's layout **and independently re-checked inside every mutating server action and route handler**

To swap in a real identity provider (Auth.js, Clerk, WorkOS), `getSession` and `requireAdmin` in `lib/auth.ts` are the only two integration points.

## Payments

The checkout collects card details, validates their format in the browser, and **deliberately does not send them anywhere**. The `placeOrder` server action's payload contains contact details, the delivery address, line item IDs and quantities — no PAN, no expiry, no CVC. There is no code path in this repository that transmits or stores card data.

To take real payments, replace the card block in `components/store/checkout-form.tsx` with [Stripe Elements](https://stripe.com/docs/payments/elements). Elements renders the card input inside a Stripe-hosted iframe, so the number never enters your DOM or your server, which keeps you out of PCI scope. `placeOrder` already computes authoritative totals server-side, which is exactly what you need to create a PaymentIntent.

## Security notes

Worth being explicit, since this handles a checkout form:

- **Prices are never trusted from the client.** `placeOrder` re-reads every line item's price from the catalogue and recomputes discount, delivery and VAT server-side. A tampered request cannot buy a monitor for a penny.
- **Stock is re-checked at order time**, and quantities are clamped to what's actually available.
- **Admin auth is verified in the layout *and* in every mutating action** — never in middleware alone, which is the pattern behind [CVE-2025-29927](https://nextjs.org/blog/cve-2025-29927). The `/api/admin/export` route handler does its own check and returns 401, because route handlers aren't covered by layouts.
- **All input is validated with Zod** at the server boundary — checkout, the product form, and every CSV row.
- **No card data is transmitted or stored** (see above).
- `robots.txt` disallows `/admin`, `/api`, `/cart`, `/checkout` and `/search`; admin pages also send `noindex`.

The single shared password is demo-grade. Put a real IdP in front of it before it holds anything you care about.

## Design system

Tailwind CSS v4, configured entirely in CSS — there is no `tailwind.config.js`.

All colour, shadow and animation tokens are declared in an `@theme` block in `app/globals.css` using **oklch**, which keeps light and dark perceptually matched. Because they're theme tokens, Tailwind generates the utilities automatically: `--color-ink` gives you `text-ink`, `bg-ink`, `border-ink`.

Dark mode re-points the same tokens under a `.dark` class (wired up with `@custom-variant`), so **no component contains a single `dark:` colour override** — the palette swaps underneath them.

| Token group | Purpose |
| --- | --- |
| `canvas`, `surface`, `surface-2` | Page and card backgrounds |
| `line`, `line-strong` | Borders and dividers |
| `ink`, `ink-2`, `ink-3` | Primary, secondary and tertiary text |
| `accent`, `accent-hover`, `accent-soft`, `accent-ink` | Interactive accent |
| `sale`, `success`, `warn` (+ `-soft`) | Semantic states |

Type is Geist Sans and Geist Mono via `next/font`. Prices and all tabular figures use a `.tabular` utility so numbers don't jitter as they change.

## Project structure

```
app/
  (store)/                   Storefront route group — header, footer, cart drawer, toaster
    page.tsx                 Homepage
    products/                Catalogue (page.tsx) and product detail ([slug])
    collections/[slug]/      Category landing pages
    cart/                    Full cart page
    checkout/                Checkout form and success/ confirmation
    search/                  Search results
  admin/
    login/                   Public sign-in page (outside the auth guard)
    (protected)/             Auth-guarded group
      page.tsx               Dashboard
      products/              Data grid, editor ([id]), new/
      orders/                Order management
      import/                CSV import
  actions/
    orders.ts                placeOrder — server-authoritative pricing
    admin.ts                 Auth, product CRUD, bulk ops, CSV import
  api/admin/export/          CSV export route handler
  robots.ts  sitemap.ts      SEO
components/
  store/                     Storefront components
  admin/                     Admin components (shell, tables, charts, forms)
  ui/                        Shared primitives — button, field, card, badge, stars
lib/
  data/catalog.ts            Seeded product generator (deterministic)
  data/orders.ts             Seeded order history (deterministic)
  store.ts                   THE DATA LAYER — the only module that touches storage
  csv.ts                     Header mapping, row validation, import/export
  pricing.ts                 Shared pricing rules (client cart + server orders)
  cart.ts                    Zustand cart store, persisted
  auth.ts                    Session signing and verification
  search-params.ts           URL query ⇄ store query translation
  types.ts                   Domain types
```

### A note on `lib/pricing.ts`

Pricing constants live in their own module rather than in `lib/cart.ts`, because `cart.ts` is a `"use client"` module. Importing values from a client module into a server action turns them into client reference stubs, which fails at runtime. Keeping the arithmetic in a neutral module means the browser cart and the server-side order action compute identical totals from one source of truth.

## Configuration reference

Things you'll most likely want to change, and where:

| What | Where |
| --- | --- |
| Currency and locale | `CURRENCY` and the `Intl` formatters in `lib/utils.ts` |
| Free delivery threshold, delivery cost, VAT rate | `lib/pricing.ts` |
| Discount codes | `DISCOUNT_CODES` in `lib/pricing.ts` |
| Categories and subcategories | `CATEGORIES` in `lib/data/catalog.ts` |
| Colour palette, dark mode, shadows | `@theme` block in `app/globals.css` |
| Products per page (storefront / admin) | `perPage` in `lib/search-params.ts` / `PER_PAGE` in `components/admin/products-table.tsx` |
| CSV column aliases | `HEADER_ALIASES` in `lib/csv.ts` |
| Placeholder image source | `images` in `lib/data/catalog.ts` and `next.config.ts` `remotePatterns` |

## Extending it

Reasonable next steps, roughly in order of value:

1. **Add a database** — swap the bodies in `lib/store.ts` (see above)
2. **Real payments** — Stripe Elements + PaymentIntents in the checkout
3. **Real auth** — replace `getSession`/`requireAdmin` with Auth.js or Clerk
4. **Image uploads** — Vercel Blob or UploadThing, replacing the URL text field in the product editor
5. **Transactional email** — Resend or Postmark, triggered from `placeOrder`
6. **Customer accounts** — order history, saved addresses, a real wishlist (the heart button is currently local-only)
7. **Product reviews** — ratings are seeded data today

## Known limitations

Being upfront about what this is and isn't:

- **Data is in-memory and per-instance.** Writes don't survive a redeploy or an instance recycle. This is the documented trade-off of running without a database.
- **No payment processing.** Card fields validate format only.
- **Single shared admin password.** No user accounts, roles or audit log.
- **Wishlist is cosmetic** — it toggles and toasts but isn't persisted.
- **Newsletter signup and several footer links are inert**, as you'd expect in a demo storefront.
- **Product imagery is random.** Picsum returns arbitrary photos, so a "Merino Crew" may be illustrated by a landscape. The seeding makes it stable and distinct per product, not semantically correct.

## Stack

Next.js 16 (App Router, Server Components, Server Actions) · React 19 · TypeScript 5.7 · Tailwind CSS v4 · Zustand 5 · Zod 4 · Recharts 3 · Motion · PapaParse · Sonner · lucide-react

## License

MIT
