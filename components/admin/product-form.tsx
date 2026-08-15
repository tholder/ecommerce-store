"use client";

import { ArrowLeft, ExternalLink, ImageIcon, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useActionState } from "react";
import { toast } from "sonner";

import { bulkDeleteProducts, saveProduct, type ProductFormState } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/field";
import { Card } from "@/components/ui/primitives";
import type { Category, Product } from "@/lib/types";

export function ProductForm({
  product,
  categories,
}: {
  product: Product | null;
  categories: Category[];
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<ProductFormState | undefined, FormData>(
    saveProduct,
    undefined,
  );
  const [images, setImages] = React.useState(product?.images.join("\n") ?? "");
  const [deleting, startDelete] = React.useTransition();

  const imageList = images
    .split(/[\n,]/)
    .map((u) => u.trim())
    .filter((u) => /^https?:\/\//i.test(u));

  const err = (field: string) => state?.fieldErrors?.[field];

  React.useEffect(() => {
    if (state?.error) toast.error(state.error);
  }, [state]);

  function handleDelete() {
    if (!product) return;
    if (!window.confirm(`Delete “${product.name}”? This cannot be undone.`)) return;
    startDelete(async () => {
      await bulkDeleteProducts([product.id]);
      toast.success(`Deleted ${product.name}`);
      router.push("/admin/products");
    });
  }

  return (
    <form action={formAction} className="space-y-5">
      {product && <input type="hidden" name="id" value={product.id} />}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin/products"
            className="text-ink-3 hover:text-ink mb-2 inline-flex items-center gap-1.5 text-xs transition-colors"
          >
            <ArrowLeft className="size-3.5" /> Back to products
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">
            {product ? product.name : "New product"}
          </h1>
          {product && (
            <p className="text-ink-3 mt-1 text-xs">
              {product.id} ·{" "}
              <Link
                href={`/products/${product.slug}`}
                target="_blank"
                className="hover:text-accent inline-flex items-center gap-1"
              >
                /products/{product.slug} <ExternalLink className="size-3" />
              </Link>
            </p>
          )}
        </div>

        <div className="flex gap-2">
          {product && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDelete}
              loading={deleting}
              className="text-sale"
            >
              <Trash2 className="size-3.5" /> Delete
            </Button>
          )}
          <Button type="submit" variant="primary" size="sm" loading={pending}>
            {product ? "Save changes" : "Create product"}
          </Button>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_20rem]">
        <div className="space-y-5">
          <Card className="space-y-4 p-5">
            <h2 className="text-sm font-semibold">Basics</h2>

            <Field label="Product name" required htmlFor="name" error={err("name")}>
              <Input
                id="name"
                name="name"
                required
                defaultValue={product?.name}
                placeholder="Alpine Merino Crew"
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Brand" required htmlFor="brand" error={err("brand")}>
                <Input id="brand" name="brand" required defaultValue={product?.brand} placeholder="Northgate" />
              </Field>
              <Field
                label="URL slug"
                htmlFor="slug"
                hint="Leave blank to generate from brand and name."
                error={err("slug")}
              >
                <Input id="slug" name="slug" defaultValue={product?.slug} placeholder="northgate-alpine-merino-crew" />
              </Field>
            </div>

            <Field label="Tagline" htmlFor="tagline" hint="Shown under the product name on cards.">
              <Input
                id="tagline"
                name="tagline"
                defaultValue={product?.tagline}
                placeholder="Knitwear · Northgate"
              />
            </Field>

            <Field label="Description" htmlFor="description" hint="Blank lines separate paragraphs.">
              <Textarea
                id="description"
                name="description"
                rows={7}
                defaultValue={product?.description}
                placeholder="What it is, what it's made of, and why it's worth the money."
              />
            </Field>
          </Card>

          <Card className="space-y-4 p-5">
            <h2 className="text-sm font-semibold">Pricing & inventory</h2>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Price (£)" required htmlFor="price" error={err("price")}>
                <Input
                  id="price"
                  name="price"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  defaultValue={product ? (product.price / 100).toFixed(2) : ""}
                  placeholder="89.00"
                  className="tabular"
                />
              </Field>
              <Field
                label="Compare at (£)"
                htmlFor="compareAtPrice"
                hint="Shows as a strikethrough."
                error={err("compareAtPrice")}
              >
                <Input
                  id="compareAtPrice"
                  name="compareAtPrice"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={
                    product?.compareAtPrice ? (product.compareAtPrice / 100).toFixed(2) : ""
                  }
                  placeholder="120.00"
                  className="tabular"
                />
              </Field>
              <Field label="Stock" required htmlFor="stock" error={err("stock")}>
                <Input
                  id="stock"
                  name="stock"
                  type="number"
                  min="0"
                  required
                  defaultValue={product?.stock ?? 0}
                  className="tabular"
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="SKU" htmlFor="sku" error={err("sku")}>
                <Input id="sku" name="sku" defaultValue={product?.sku} placeholder="APP-1042" />
              </Field>
              <Field label="Rating" htmlFor="rating" hint="0–5" error={err("rating")}>
                <Input
                  id="rating"
                  name="rating"
                  type="number"
                  step="0.1"
                  min="0"
                  max="5"
                  defaultValue={product?.rating ?? 4.5}
                  className="tabular"
                />
              </Field>
              <Field label="Review count" htmlFor="reviewCount" error={err("reviewCount")}>
                <Input
                  id="reviewCount"
                  name="reviewCount"
                  type="number"
                  min="0"
                  defaultValue={product?.reviewCount ?? 0}
                  className="tabular"
                />
              </Field>
            </div>
          </Card>

          <Card className="space-y-4 p-5">
            <div>
              <h2 className="text-sm font-semibold">Images</h2>
              <p className="text-ink-3 mt-1 text-xs">
                One URL per line. Leave blank and we'll generate deterministic placeholders from
                Picsum based on the slug.
              </p>
            </div>

            <Textarea
              name="images"
              rows={4}
              value={images}
              onChange={(e) => setImages(e.target.value)}
              placeholder={"https://picsum.photos/seed/example/900/1125"}
              className="font-mono text-xs"
            />

            {imageList.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {imageList.map((src, i) => (
                  <div
                    key={`${src}-${i}`}
                    className="bg-surface-2 border-line relative size-20 overflow-hidden rounded-lg border"
                  >
                    <Image src={src} alt="" fill sizes="80px" className="object-cover" unoptimized />
                  </div>
                ))}
              </div>
            ) : (
              <div className="border-line text-ink-3 flex items-center gap-2 rounded-lg border border-dashed px-3 py-4 text-xs">
                <ImageIcon className="size-4" /> No image URLs yet — placeholders will be used.
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card className="space-y-4 p-5">
            <h2 className="text-sm font-semibold">Organisation</h2>

            <Field label="Status" htmlFor="status">
              <Select id="status" name="status" defaultValue={product?.status ?? "active"}>
                <option value="active">Active — visible in the store</option>
                <option value="draft">Draft — hidden</option>
                <option value="archived">Archived</option>
              </Select>
            </Field>

            <Field label="Category" required htmlFor="category" error={err("category")}>
              <Select id="category" name="category" defaultValue={product?.category ?? "apparel"}>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Subcategory" htmlFor="subcategory">
              <Input
                id="subcategory"
                name="subcategory"
                defaultValue={product?.subcategory}
                placeholder="Knitwear"
                list="subcategory-options"
              />
            </Field>
            <datalist id="subcategory-options">
              {[...new Set(categories.flatMap((c) => c.subcategories))].map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>

            <div className="pt-1">
              <Checkbox
                name="featured"
                defaultChecked={product?.featured}
                label="Feature on the homepage"
              />
            </div>
          </Card>

          <Card className="space-y-4 p-5">
            <h2 className="text-sm font-semibold">Variants & tags</h2>

            <Field label="Colours" htmlFor="colors" hint="Comma separated.">
              <Input
                id="colors"
                name="colors"
                defaultValue={product?.colors.join(", ")}
                placeholder="Charcoal, Bone, Olive"
              />
            </Field>

            <Field label="Sizes" htmlFor="sizes" hint="Comma separated. Leave blank for one-size.">
              <Input
                id="sizes"
                name="sizes"
                defaultValue={product?.sizes.join(", ")}
                placeholder="S, M, L, XL"
              />
            </Field>

            <Field label="Tags" htmlFor="tags" hint="Comma separated. Slugified on save.">
              <Input
                id="tags"
                name="tags"
                defaultValue={product?.tags.join(", ")}
                placeholder="new-in, bestseller"
              />
            </Field>
          </Card>
        </div>
      </div>
    </form>
  );
}
