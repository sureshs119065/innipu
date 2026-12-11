import type { Metadata } from "next";

export const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const ogImage = (title: string) => `/og?title=${encodeURIComponent(title)}`;

export function pageMeta(title: string, description: string, path: string, image?: string | null): Metadata {
  const images = [image || ogImage(title)];
  return {
    title: `${title} | Mother Select`,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: "Mother Select", locale: "en_IN", type: "website", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export const breadcrumbLd = (items: [name: string, path: string][]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE}${path}` })),
});
