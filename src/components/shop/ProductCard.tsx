import { ProductName } from "@/components/i18n/T";
import Image from "next/image";
import Link from "next/link";
import { FLAVORS } from "@/lib/flavors";
import { SweetArt } from "@/components/home/SweetArt";
import { QuickAdd } from "@/components/shop/QuickAdd";
import { FeedButton } from "@/components/mascot/FeedButton";
import { formatINR } from "@/lib/format";
import { minPrice } from "@/lib/shop/filters";
import type { Product } from "@/types/shop";

export function ProductCard({ product: p, priority = false }: { product: Product; priority?: boolean }) {
  const flavor = FLAVORS.find((f) => f.slug === p.flavor);
  return (
    <article data-monkey-food={p.slug} className="group relative flex min-w-0 flex-col overflow-hidden rounded-card border-[3px] border-ink bg-white text-ink shadow-[0_6px_0_0_#0B1226] transition-transform duration-300 hover:-translate-y-1">
      <FeedButton slug={p.slug} name={p.name} />
      <Link href={`/shop/${p.slug}`} className="block flex-1">
        <div
          className="relative flex aspect-square items-center justify-center"
          style={{ background: flavor?.bg ?? "#FFF0CC" }}
        >
          {p.imageUrl ? (
            <Image
              src={p.imageUrl}
              alt={p.name}
              fill
              sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, (max-width: 1279px) 25vw, 240px"
              priority={priority}
              className="object-cover"
            />
          ) : (
            <SweetArt slug={flavor?.slug ?? "petti"} accent={flavor?.accent ?? "#E0B35C"} className="h-24 w-auto" />
          )}
          {p.isDemo && (
            <span className="absolute left-2 top-2 rounded-full bg-ink px-2 py-0.5 text-xs font-semibold text-cream">
              Demo
            </span>
          )}
        </div>
        <div className="space-y-0.5 p-3">
          <h3 className="font-display text-lg font-bold leading-tight"><ProductName name={p.name} /></h3>
          {p.town && <p className="text-sm text-ink/70">{p.town}</p>}
          <p className="mt-1 inline-block -rotate-2 rounded-full border-2 border-ink bg-flavor-mysore px-2.5 py-0.5 font-display font-extrabold">From {formatINR(minPrice(p))}</p>
        </div>
      </Link>
      <div className="px-3 pb-3">
        <QuickAdd product={p} />
      </div>
    </article>
  );
}
