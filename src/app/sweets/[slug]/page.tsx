import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { T } from "@/components/i18n/T";
import { JsonLd } from "@/components/seo/JsonLd";
import { ProductCard } from "@/components/shop/ProductCard";
import { LANDINGS } from "@/lib/landing";
import { breadcrumbLd, pageMeta } from "@/lib/seo";
import { getCatalog } from "@/lib/shop/queries";

type Params = Promise<{ slug: string }>;

export const revalidate = 300;
export const dynamicParams = false;
export const generateStaticParams = () => LANDINGS.map((l) => ({ slug: l.slug }));

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const l = LANDINGS.find((x) => x.slug === slug);
  return l ? pageMeta(l.title, l.description, `/sweets/${l.slug}`) : {};
}

export default async function LandingPage({ params }: { params: Params }) {
  const { slug } = await params;
  const l = LANDINGS.find((x) => x.slug === slug);
  if (!l) notFound();
  const items = (await getCatalog()).filter((p) => p.flavor && l.flavors.includes(p.flavor));

  return (
    <div className="mx-auto max-w-screen-xl px-4 pb-10 pt-6">
      <JsonLd data={breadcrumbLd([["Home", "/"], [l.title, `/sweets/${l.slug}`]])} />
      <h1 className="font-display text-4xl font-extrabold"><T en={l.title} ta={l.titleTa} /></h1>
      {l.text.map((t, i) => (
        <p key={t} className="mt-3 max-w-2xl text-base text-ink/80"><T en={t} ta={l.textTa[i]} /></p>
      ))}
      <Link href="/gift-box" className="pill-btn my-5 bg-flavor-mysore text-ink">
        <T en="Build a gift box" ta="பரிசு பெட்டி உருவாக்க" />
      </Link>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {items.map((p) => (
          <li key={p.id} className="min-w-0"><ProductCard product={p} /></li>
        ))}
      </ul>
    </div>
  );
}
