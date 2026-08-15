import { ArrowRight, PackageCheck, RefreshCw, Sparkles, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { ProductGrid } from "@/components/store/product-card";
import { ButtonLink } from "@/components/ui/button";
import { Badge, SectionHeading } from "@/components/ui/primitives";
import {
  getCategoryCounts,
  getFeaturedProducts,
  getNewArrivals,
  getOnSale,
  listCategories,
} from "@/lib/store";
import { formatPrice } from "@/lib/utils";

export default async function HomePage() {
  const [featured, newArrivals, onSale, categories, counts] = await Promise.all([
    getFeaturedProducts(8),
    getNewArrivals(4),
    getOnSale(4),
    listCategories(),
    getCategoryCounts(),
  ]);

  const hero = featured[0] ?? newArrivals[0];

  return (
    <>
      <Hero product={hero} />

      <div className="container-page">
        <ValueProps />

        <section className="py-16">
          <SectionHeading
            eyebrow="Browse"
            title="Shop by collection"
            description="Eight categories, one standard. Everything is chosen the same way: does it last, can it be repaired, would we buy it ourselves."
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category, i) => (
              <Link
                key={category.slug}
                href={`/collections/${category.slug}`}
                className="group border-line rounded-card relative overflow-hidden border"
              >
                <div className="relative aspect-5/4 overflow-hidden">
                  <Image
                    src={category.image}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                    priority={i < 2}
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/25 to-transparent" />
                </div>
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold tracking-tight">{category.name}</h3>
                    <span className="text-[0.6875rem] text-white/75">
                      {counts[category.slug] ?? 0}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/80">
                    {category.blurb}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="py-16">
          <SectionHeading
            eyebrow="Editors' picks"
            title="Featured this season"
            action={
              <ButtonLink href="/products" variant="outline" size="sm">
                Shop all <ArrowRight className="size-3.5" />
              </ButtonLink>
            }
          />
          <ProductGrid products={featured.slice(0, 8)} className="mt-8" />
        </section>

        {onSale.length > 0 && (
          <section className="py-16">
            <div className="bg-surface border-line rounded-card overflow-hidden border">
              <div className="grid lg:grid-cols-[1fr_1.6fr]">
                <div className="flex flex-col justify-center gap-4 p-8 lg:p-12">
                  <Badge tone="sale" className="w-fit">
                    Up to 40% off
                  </Badge>
                  <h2 className="text-3xl font-semibold tracking-tight text-balance">
                    End-of-season markdowns
                  </h2>
                  <p className="text-ink-2 text-sm leading-relaxed">
                    Last-run colourways and discontinued sizes, reduced while they last. Same
                    guarantee, same returns policy — just less money.
                  </p>
                  <ButtonLink href="/products?sale=1" variant="primary" size="md" className="w-fit">
                    Shop the sale <ArrowRight className="size-4" />
                  </ButtonLink>
                </div>
                <div className="border-line grid grid-cols-2 gap-px border-l bg-line sm:grid-cols-4">
                  {onSale.map((p) => (
                    <Link
                      key={p.id}
                      href={`/products/${p.slug}`}
                      className="bg-surface group relative flex flex-col"
                    >
                      <div className="relative aspect-square overflow-hidden">
                        <Image
                          src={p.images[0]}
                          alt={p.name}
                          fill
                          sizes="(min-width: 1024px) 15vw, 45vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div className="p-3">
                        <p className="group-hover:text-accent line-clamp-1 text-xs font-medium transition-colors">
                          {p.name}
                        </p>
                        <p className="tabular mt-1 flex items-baseline gap-1.5">
                          <span className="text-sale text-xs font-semibold">
                            {formatPrice(p.price)}
                          </span>
                          {p.compareAtPrice && (
                            <span className="text-ink-3 text-[0.6875rem] line-through">
                              {formatPrice(p.compareAtPrice)}
                            </span>
                          )}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="pt-4 pb-20">
          <SectionHeading
            eyebrow="Just landed"
            title="New arrivals"
            action={
              <ButtonLink href="/products?sort=newest" variant="outline" size="sm">
                See everything new <ArrowRight className="size-3.5" />
              </ButtonLink>
            }
          />
          <ProductGrid products={newArrivals} className="mt-8" priorityCount={0} />
        </section>
      </div>
    </>
  );
}

function Hero({ product }: { product: { slug: string; images: string[]; name: string } | undefined }) {
  return (
    <section className="border-line relative border-b">
      <div className="container-page">
        <div className="grid items-center gap-10 py-14 lg:grid-cols-2 lg:gap-16 lg:py-20">
          <div className="animate-fade-up max-w-xl">
            <Badge tone="accent" className="mb-5">
              <Sparkles className="size-3" /> New season, same standard
            </Badge>
            <h1 className="text-4xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance sm:text-5xl lg:text-6xl">
              Things worth keeping for a decade.
            </h1>
            <p className="text-ink-2 mt-5 max-w-md text-base leading-relaxed">
              Apparel, footwear, electronics and homeware from makers who publish their factories
              and stock their spare parts. No seasonal churn, no fast fashion.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/products" size="lg" variant="primary">
                Shop everything <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink href="/collections/apparel" size="lg" variant="outline">
                Browse apparel
              </ButtonLink>
            </div>

            <dl className="border-line mt-10 grid max-w-md grid-cols-3 gap-4 border-t pt-6">
              {[
                ["11 yrs", "Average product lifespan"],
                ["4.8/5", "From 21,400 reviews"],
                ["48 hrs", "UK dispatch time"],
              ].map(([value, label]) => (
                <div key={label}>
                  <dt className="tabular text-lg font-semibold tracking-tight">{value}</dt>
                  <dd className="text-ink-3 mt-0.5 text-[0.6875rem] leading-snug">{label}</dd>
                </div>
              ))}
            </dl>
          </div>

          {product && (
            <Link
              href={`/products/${product.slug}`}
              className="group border-line rounded-card relative block overflow-hidden border"
            >
              <div className="relative aspect-4/3 lg:aspect-4/5">
                <Image
                  src={product.images[0]}
                  alt={product.name}
                  fill
                  priority
                  sizes="(min-width: 1024px) 48vw, 100vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />
              </div>
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 text-white">
                <div>
                  <p className="text-[0.6875rem] tracking-[0.12em] text-white/70 uppercase">
                    Featured
                  </p>
                  <p className="mt-1 text-lg font-semibold">{product.name}</p>
                </div>
                <span className="rounded-full bg-white/15 p-2.5 backdrop-blur transition-colors group-hover:bg-white/25">
                  <ArrowRight className="size-4" />
                </span>
              </div>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

function ValueProps() {
  const items = [
    [Truck, "Free UK delivery", "On every order over £75, dispatched within 48 hours."],
    [RefreshCw, "30-day returns", "Changed your mind? Send it back, we pay postage."],
    [PackageCheck, "Repairs, not landfill", "We stock spares and fix things for as long as we can."],
  ] as const;

  return (
    <div className="border-line grid gap-6 border-b py-10 sm:grid-cols-3">
      {items.map(([Icon, title, body]) => (
        <div key={title} className="flex gap-3.5">
          <div className="bg-accent-soft text-accent-ink h-fit rounded-xl p-2.5">
            <Icon className="size-4" />
          </div>
          <div>
            <p className="text-sm font-semibold">{title}</p>
            <p className="text-ink-2 mt-1 text-xs leading-relaxed">{body}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
