import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ProductResults, ProductResultsSkeleton } from "@/components/store/product-results";
import { CATEGORIES, CATEGORY_BY_SLUG } from "@/lib/data/catalog";
import type { RawSearchParams } from "@/lib/search-params";

/** Pre-render every collection at build time — they're a fixed, known set. */
export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = CATEGORY_BY_SLUG.get(slug);
  if (!category) return { title: "Collection not found" };
  return {
    title: category.name,
    description: category.blurb,
    openGraph: { title: `${category.name} · Aurora`, description: category.blurb },
  };
}

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RawSearchParams>;
}) {
  const [{ slug }, search] = await Promise.all([params, searchParams]);
  const category = CATEGORY_BY_SLUG.get(slug);
  if (!category) notFound();

  return (
    <div>
      <section className="border-line relative border-b">
        <div className="absolute inset-0">
          <Image src={category.image} alt="" fill priority className="object-cover" />
          <div className="absolute inset-0 bg-linear-to-r from-black/80 via-black/55 to-black/25" />
        </div>
        <div className="container-page relative py-16 lg:py-20">
          <nav className="mb-4 flex items-center gap-2 text-xs text-white/70">
            <Link href="/" className="hover:text-white">
              Home
            </Link>
            <span aria-hidden>/</span>
            <Link href="/products" className="hover:text-white">
              Shop
            </Link>
            <span aria-hidden>/</span>
            <span className="text-white">{category.name}</span>
          </nav>
          <h1 className="max-w-2xl text-4xl font-semibold tracking-[-0.03em] text-balance text-white sm:text-5xl">
            {category.name}
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/80">{category.blurb}</p>
        </div>
      </section>

      <div className="container-page py-10">
        <Suspense fallback={<ProductResultsSkeleton />}>
          <ProductResults
            params={search}
            fixedCategory={category.slug}
            emptyHref={`/collections/${category.slug}`}
          />
        </Suspense>
      </div>
    </div>
  );
}
