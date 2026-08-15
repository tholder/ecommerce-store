import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  Accordion,
  ProductGallery,
  ProductPurchasePanel,
} from "@/components/store/product-detail";
import { ProductGrid } from "@/components/store/product-card";
import { SectionHeading } from "@/components/ui/primitives";
import { CATEGORY_BY_SLUG } from "@/lib/data/catalog";
import { getProductBySlug, getRelatedProducts } from "@/lib/store";
import { formatPrice } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };

  return {
    title: product.name,
    description: product.description.split("\n")[0],
    openGraph: {
      title: `${product.name} · ${product.brand}`,
      description: product.description.split("\n")[0],
      images: [{ url: product.images[0], width: 900, height: 1125, alt: product.name }],
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product || product.status === "archived") notFound();

  const related = await getRelatedProducts(product, 4);
  const category = CATEGORY_BY_SLUG.get(product.category);

  // Product structured data so the page is eligible for rich results.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description.split("\n")[0],
    image: product.images,
    sku: product.sku,
    brand: { "@type": "Brand", name: product.brand },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: product.rating,
      reviewCount: product.reviewCount,
    },
    offers: {
      "@type": "Offer",
      price: (product.price / 100).toFixed(2),
      priceCurrency: "GBP",
      availability:
        product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="container-page py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav className="text-ink-3 mb-6 flex flex-wrap items-center gap-2 text-xs">
        <Link href="/" className="hover:text-ink">
          Home
        </Link>
        <span aria-hidden>/</span>
        {category && (
          <>
            <Link href={`/collections/${category.slug}`} className="hover:text-ink">
              {category.name}
            </Link>
            <span aria-hidden>/</span>
          </>
        )}
        <span className="text-ink-2">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
        <ProductGallery product={product} />

        <div className="lg:pt-2">
          <ProductPurchasePanel product={product} />

          <div className="mt-10">
            <Accordion
              items={[
                {
                  title: "Description",
                  content: (
                    <div className="space-y-3">
                      {product.description.split("\n\n").map((para, i) => (
                        <p key={i}>{para}</p>
                      ))}
                    </div>
                  ),
                },
                {
                  title: "Details & specification",
                  content: (
                    <dl className="grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
                      <Spec label="Brand" value={product.brand} />
                      <Spec label="Category" value={category?.name ?? product.category} />
                      <Spec label="Type" value={product.subcategory} />
                      <Spec label="SKU" value={product.sku} />
                      {product.colors.length > 0 && (
                        <Spec label="Colours" value={product.colors.join(", ")} />
                      )}
                      {product.sizes.length > 0 && (
                        <Spec label="Sizes" value={product.sizes.join(", ")} />
                      )}
                      <Spec label="Price" value={formatPrice(product.price)} />
                    </dl>
                  ),
                },
                {
                  title: "Delivery & returns",
                  content: (
                    <div className="space-y-2">
                      <p>
                        Free standard delivery on UK orders over £75, otherwise £4.95. Orders placed
                        before 2pm are dispatched the same working day.
                      </p>
                      <p>
                        Not right? Send it back within 30 days for a full refund — we cover the
                        return postage, and you don't need to give a reason.
                      </p>
                    </div>
                  ),
                },
              ]}
            />
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <SectionHeading eyebrow="You might also like" title="Pairs well with" />
          <ProductGrid products={related} className="mt-8" priorityCount={0} />
        </section>
      )}
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-ink-3">{label}</dt>
      <dd className="text-ink">{value}</dd>
    </>
  );
}
