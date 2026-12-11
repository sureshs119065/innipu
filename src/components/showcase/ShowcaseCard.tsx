"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Star } from "lucide-react";
import { useCart } from "@/stores/cart";
import { discountPct, rupees } from "@/lib/showcase";
import type { Product } from "@/types/shop";

export type CardData = {
  slug: string;
  name: string;
  town: string | null;
  image: string;
  flavor: Product["flavor"];
  // Fallback price when the live catalog is unavailable.
  pricePaise: number;
  mrpPaise: number;
  weight: string;
  product?: Product; // live catalog row: enables weight switch + Add to cart
  rating?: number;
  couponPaise?: number;
};

export function ShowcaseCard({ d, priority = false, compact = false }: { d: CardData; priority?: boolean; compact?: boolean }) {
  const addItem = useCart((s) => s.addItem);
  const variants = d.product?.variants ?? [];
  const [vi, setVi] = useState(() => Math.max(0, variants.findIndex((v) => v.availableQty > 0)));
  const v = variants[vi];
  const price = v?.pricePaise ?? d.pricePaise;
  const mrp = v?.mrpPaise ?? d.mrpPaise;
  const off = discountPct(price, mrp);
  const soldOut = !!d.product && !variants.some((x) => x.availableQty > 0);

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-[22px] bg-white text-ink shadow-[0_10px_30px_-12px_rgba(11,18,38,0.25)] transition-transform duration-300 hover:-translate-y-1">
      <Link href={`/shop/${d.slug}`} className="relative block aspect-[4/3.4] overflow-hidden bg-gradient-to-b from-[#f4efe6] to-[#e9e2d4]">
        <Image
          src={d.image}
          alt={d.name}
          fill
          priority={priority}
          sizes="(min-width:1024px) 22vw, 50vw"
          className="object-contain p-2 drop-shadow-[0_14px_14px_rgba(0,0,0,0.25)] transition-transform duration-500 group-hover:scale-[1.06]"
        />
        {d.rating ? (
          <span className="absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-sm font-medium shadow">
            <Star size={15} aria-hidden className="fill-amber-400 text-amber-400" /> {d.rating.toFixed(2)}
          </span>
        ) : null}
      </Link>

      <div className={`flex flex-1 flex-col gap-2 ${compact ? "p-3" : "p-4"} bg-[#f7f7f8]`}>
        {d.town && (
          <span className="self-start rounded-md border border-[#2fb3c0]/50 bg-[#ecfafb] px-2 py-1 text-xs font-medium text-[#1a8f9b]">
            {d.town} Special
          </span>
        )}
        <h3 className="min-h-[2.6em] text-[15px] font-medium leading-snug">{d.name}</h3>
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-lg font-bold">{rupees(price)}</span>
          {off > 0 && (
            <>
              <s className="text-sm text-ink/45">{rupees(mrp)}</s>
              <span className="text-sm font-semibold text-green-600">-{off}%</span>
            </>
          )}
        </p>

        <div className="mt-auto flex flex-col gap-2 pt-1">
          {variants.length > 1 ? (
            <div role="group" aria-label="Pack size" className="grid grid-cols-2 gap-1.5">
              {variants.map((x, k) => (
                <button
                  key={x.id}
                  type="button"
                  aria-pressed={k === vi}
                  onClick={() => setVi(k)}
                  className={`min-h-[40px] rounded-lg border px-2 text-sm transition-colors ${
                    k === vi ? "border-ink/30 bg-[#ececef]" : "border-ink/10 bg-white text-ink/60"
                  }`}
                >
                  {x.label}
                </button>
              ))}
            </div>
          ) : (
            <span className="rounded-lg border border-ink/15 bg-[#ececef] px-3 py-2 text-center text-sm">{v?.label ?? d.weight}</span>
          )}
          {soldOut ? (
            <span className="rounded-xl bg-ink/10 px-4 py-2.5 text-center text-sm font-semibold text-ink/60">Sold out</span>
          ) : v && d.product ? (
            <button
              type="button"
              disabled={v.availableQty <= 0}
              onClick={() =>
                addItem({ variantId: v.id, productSlug: d.slug, name: d.name, label: v.label, flavor: d.flavor, unitPaise: v.pricePaise })
              }
              aria-label={`Add ${d.name}, ${v.label}, to cart`}
              className="min-h-touch w-full rounded-xl bg-[#2fb3c0] px-4 py-2.5 text-center font-semibold text-white transition active:scale-95 disabled:opacity-40"
            >
              Add
            </button>
          ) : (
            <Link href={`/shop/${d.slug}`} className="flex min-h-touch w-full items-center justify-center rounded-xl bg-[#2fb3c0] px-4 py-2.5 font-semibold text-white">
              Add
            </Link>
          )}
        </div>
        {d.couponPaise ? (
          <p className="self-start rounded-md bg-green-50 px-2 py-1 text-sm font-semibold text-green-700">
            With coupon ₹{Math.round(d.couponPaise / 100)}
          </p>
        ) : null}
      </div>
    </article>
  );
}
