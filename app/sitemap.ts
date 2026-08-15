import type { MetadataRoute } from "next";

import { CATEGORIES } from "@/lib/data/catalog";
import { listProducts } from "@/lib/store";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://aurora-commerce.vercel.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { items } = await listProducts({ perPage: 200, status: "active" });

  return [
    { url: BASE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${BASE_URL}/products`, changeFrequency: "daily", priority: 0.9 },
    ...CATEGORIES.map((c) => ({
      url: `${BASE_URL}/collections/${c.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...items.map((p) => ({
      url: `${BASE_URL}/products/${p.slug}`,
      lastModified: new Date(p.createdAt),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
