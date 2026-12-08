import type { MetadataRoute } from "next";
import { getAllProductSlugs } from "@/lib/data/catalog";
import { env } from "@/lib/env";

/** Storefront pages only — /account, /admin and /checkout are excluded (and noindex). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env("NEXT_PUBLIC_SITE_URL").replace(/\/$/, "");
  const slugs = await getAllProductSlugs();
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/shop`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/shop?category=LINE`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/shop?category=BAIT`, changeFrequency: "weekly", priority: 0.8 },
    ...slugs.map((slug) => ({
      url: `${base}/products/${slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
