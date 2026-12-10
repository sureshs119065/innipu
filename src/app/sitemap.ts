import { LANDINGS } from "@/lib/landing";
import type { MetadataRoute } from "next";
import { FESTIVALS } from "@/lib/festivals";
import { getCatalog } from "@/lib/shop/queries";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const products = await getCatalog();
  return [
    { url: `${SITE}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/shop`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE}/gift-box`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    ...LANDINGS.map((l) => ({ url: `${SITE}/sweets/${l.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...["shipping", "refunds", "privacy", "terms"].map((s) => ({ url: `${SITE}/policies/${s}`, lastModified: now, changeFrequency: "yearly" as const, priority: 0.3 })),
    ...FESTIVALS.map((f) => ({
      url: `${SITE}/collections/${f.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...products.map((p) => ({
      url: `${SITE}/shop/${p.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
