import { ProductName } from "@/components/i18n/T";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE, breadcrumbLd, pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { PurchasePanel } from "@/components/shop/PurchasePanel";
import { Reviews } from "@/components/shop/Reviews";
import { cleanDescription } from "@/lib/format";
import { ProductCard } from "@/components/shop/ProductCard";
import { getCatalog, getProductBySlug, getReviewStats } from "@/lib/shop/queries";

type Params = Promise<{ slug: string }>;

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return { title: "Not found | Mother Select" };
  const desc = `${cleanDescription(p.description)} ${p.town ? `Made in ${p.town}.` : ""} Packed fresh and delivered by Mother Select.`.trim();
  return pageMeta(p.name, desc, `/shop/${p.slug}`, p.imageUrl);
}

const rupees = (paise: number) => (paise / 100).toFixed(2);

export default async function ProductPage({ params }: { params: Params }) {
  const p = await getProductBySlug((await params).slug);
  if (!p) notFound();
  const stats = await getReviewStats(p.id);
  const all = await getCatalog();
  const similar = [...all.filter((x) => x.id !== p.id && x.type === p.type && x.flavor === p.flavor), ...all.filter((x) => x.id !== p.id && x.type === p.type && x.flavor !== p.flavor), ...all.filter((x) => x.id !== p.id && x.type !== p.type)]
    .filter((x, n, a) => a.findIndex((y) => y.id === x.id) === n)
    .slice(0, 4);
  const prices = p.variants.map((v) => v.pricePaise);
  const inStock = p.variants.some((v) => v.availableQty > 0);

  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: cleanDescription(p.description),
    sku: p.variants[0].sku,
    brand: { "@type": "Brand", name: "Mother Select" },
    url: `${SITE}/shop/${p.slug}`,
    ...(p.imageUrl ? { image: [p.imageUrl] } : {}),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "INR",
      lowPrice: rupees(Math.min(...prices)),
      highPrice: rupees(Math.max(...prices)),
      offerCount: p.variants.length,
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
    ...(stats.count > 0
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: stats.avg.toFixed(1), reviewCount: stats.count } }
      : {}),
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-44 pt-4 lg:px-8 lg:pb-16">
      <JsonLd data={ld} />
      <JsonLd data={breadcrumbLd([["Home", "/"], ["Shop", "/shop"], [p.name, `/shop/${p.slug}`]])} />
      <Link href="/shop" className="inline-flex min-h-touch items-center gap-1 text-base font-medium text-silk-700">
        <ChevronLeft size={20} aria-hidden /> Shop
      </Link>

      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-12">
      <div className="lg:sticky lg:top-24">
      <ProductGallery product={p} />
      </div>

      <div className="min-w-0">

      <div className="mt-5 lg:mt-0">
        {p.isDemo && <p className="mb-2 inline-block rounded-full bg-flavor-mysore px-3 py-0.5 text-sm font-semibold text-ink">Demo data</p>}
        <h1 className="font-display text-4xl font-extrabold"><ProductName name={p.name} /></h1>
        {(p.town || p.originShop) && (
          <p className="mt-1 text-base text-ink/80">
            {[p.originShop, p.town].filter(Boolean).join(" · ")}
          </p>
        )}
        {p.description && <p className="mt-3 text-base text-ink/80">{cleanDescription(p.description)}</p>}
      </div>

      <div className="mt-6">
        <PurchasePanel product={p} />
      </div>

      <div className="mt-8 divide-y divide-ink/10 rounded-card bg-white shadow-sm ring-1 ring-ink/10 px-5">
        <details className="group py-4" open>
          <summary className="flex min-h-touch cursor-pointer items-center font-display text-xl font-bold">Ingredients</summary>
          <p className="pb-1 text-base capitalize text-ink/80">{p.ingredients.join(", ") || "Not listed"}</p>
        </details>
        <details className="py-4">
          <summary className="flex min-h-touch cursor-pointer items-center font-display text-xl font-bold">Allergens</summary>
          <p className="pb-1 text-base text-ink/80">
            {p.allergens.length ? `Contains ${p.allergens.join(", ")}.` : "No declared allergens."}
          </p>
          {p.dietary.length > 0 && <p className="pb-1 text-base capitalize text-ink/80">{p.dietary.join(", ")}</p>}
        </details>
        <details className="py-4">
          <summary className="flex min-h-touch cursor-pointer items-center font-display text-xl font-bold">Shelf life</summary>
          <p className="pb-1 text-base text-ink/80">
            Best within {p.shelfLifeDays} days of making. Each pack carries its batch and best-before date.
          </p>
        </details>
        <details className="py-4">
          <summary className="flex min-h-touch cursor-pointer items-center font-display text-xl font-bold">Where it&rsquo;s made</summary>
          <p className="pb-1 text-base text-ink/80">
            {p.originShop ? `${p.originShop}${p.town ? `, ${p.town}` : ""}.` : p.town ? `${p.town}.` : "Details coming soon."}
          </p>
        </details>
      </div>

      </div>
      </div>

      {similar.length > 0 && (
        <section className="mt-12" aria-labelledby="similar-h">
          <h2 id="similar-h" className="mb-4 font-display text-3xl font-extrabold">Similar sweets</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {similar.map((x) => <ProductCard key={x.id} product={x} />)}
          </div>
        </section>
      )}

      <Reviews productId={p.id} />
    </div>
  );
}
