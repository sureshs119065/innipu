import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/shop/ProductCard";
import { FestivalCountdown } from "@/components/shop/FestivalCountdown";
import { FESTIVALS } from "@/lib/festivals";
import { getCatalog } from "@/lib/shop/queries";

type Params = Promise<{ slug: string }>;

export function generateStaticParams() {
  return FESTIVALS.map((f) => ({ slug: f.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const f = FESTIVALS.find((x) => x.slug === slug);
  if (!f) return { title: "Not found | INIPPU" };
  return {
    title: `${f.name} sweets | INIPPU`,
    description: `${f.tagline} South Indian sweets for ${f.name}, made with real ghee.`,
    alternates: { canonical: `/collections/${f.slug}` },
  };
}

export default async function CollectionPage({ params }: { params: Params }) {
  const { slug } = await params;
  const f = FESTIVALS.find((x) => x.slug === slug);
  if (!f) notFound();
  const items = (await getCatalog()).filter((p) => p.flavor && f.flavors.includes(p.flavor));

  return (
    <div className="mx-auto max-w-screen-xl px-4 pb-10 pt-6">
      <header className="mb-6 rounded-card p-6 text-ink" style={{ background: f.color }}>
        <h1 className="font-display text-4xl font-extrabold">{f.name}</h1>
        <p className="mt-1 text-lg font-medium">{f.tagline}</p>
        <FestivalCountdown festival={f} />
      </header>
      {items.length === 0 ? (
        <div className="rounded-card bg-white shadow-sm ring-1 ring-ink/10 p-6 text-center">
          <p className="text-base">Nothing here yet.</p>
          <Link href="/shop" className="pill-btn mt-4 bg-flavor-mysore text-ink">
            Browse all sweets
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {items.map((p, i) => (
            <li key={p.id} className="min-w-0">
              <ProductCard product={p} priority={i < 2} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
