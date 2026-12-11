import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SweetArt } from "@/components/home/SweetArt";
import { FLAVORS } from "@/lib/flavors";
import type { Product } from "@/types/shop";

export function CategoryBrowser({ products }: { products: Product[] }) {
  const cats = FLAVORS.map((f) => ({ ...f, items: products.filter((p) => p.flavor === f.slug) })).filter((c) => c.items.length);
  if (!cats.length) return null;

  return (
    <section aria-labelledby="cat-title" data-monkey-perch className="mt-6">
      <h2 id="cat-title" className="text-center font-display text-3xl font-extrabold">Shop by sweet</h2>
      <ul className="mt-5 grid grid-cols-3 gap-3 md:flex md:justify-center md:gap-5">
        {cats.map((c) => {
          const img = c.items.find((p) => p.imageUrl)?.imageUrl;
          return (
            <li key={c.slug} data-monkey-food={c.slug} className="md:w-36">
              <Link
                href={c.slug === "petti" ? "/shop?type=tin" : `/shop?q=${encodeURIComponent(c.name)}`}
                className="block overflow-hidden rounded-2xl border-[3px] border-ink shadow-[0_4px_0_0_#0B1226] transition-transform hover:-rotate-2"
                style={{ background: c.bg }}
              >
                <span className="relative flex aspect-square items-center justify-center">
                  {img ? (
                    <Image src={img} alt="" fill sizes="(max-width: 767px) 33vw, 144px" className="object-cover" />
                  ) : (
                    <SweetArt slug={c.slug} accent={c.accent} className="h-16 w-auto" />
                  )}
                </span>
                <span className="flex items-center justify-between gap-1 bg-ink px-3 py-2 text-sm font-semibold text-cream">
                  {c.name} <ArrowRight size={14} aria-hidden />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}