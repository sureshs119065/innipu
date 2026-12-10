"use client";

import Image from "next/image";
import { Check, Gift } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/stores/cart";
import { formatINR } from "@/lib/format";
import type { Combo } from "@/lib/shop/combos";

const kg = (g: number) => (g >= 1000 ? `${g / 1000} kg` : `${g} g`);

export function ComboCards({ combos }: { combos: Combo[] }) {
  const addBox = useCart((s) => s.addBox);
  const [added, setAdded] = useState<string | null>(null);

  function add(c: Combo) {
    addBox({
      name: c.name,
      grams: c.grams,
      label: `${kg(c.grams)} combo · ${c.packs} packs of 250 g`,
      unitPaise: c.pricePaise,
      lines: c.items.map((i) => ({ variantId: i.variantId, name: i.name, qty: i.qty })),
    });
    setAdded(c.slug);
    window.setTimeout(() => setAdded((a) => (a === c.slug ? null : a)), 2000);
  }

  return (
    <section aria-labelledby="combo-h" className="mb-10">
      <h2 id="combo-h" className="font-display text-2xl font-extrabold">Ready-made combos</h2>
      <p className="mb-4 mt-1 text-base text-ink/70">Already packed and priced lower than buying each sweet alone.</p>
      <ul className="grid gap-4 sm:grid-cols-2">
        {combos.map((c) => (
          <li key={c.slug} className="flex flex-col overflow-hidden rounded-card bg-white shadow-sm ring-1 ring-ink/10">
            <div className="flex items-center justify-between px-4 py-3 text-ink" style={{ background: c.color }}>
              <span className="text-sm font-semibold">{c.occasion}</span>
              <span className="rounded-full bg-ink px-2.5 py-0.5 text-xs font-semibold text-cream">{c.discountPct}% off</span>
            </div>
            <div className="flex -space-x-3 px-4 pt-4" aria-hidden>
              {c.items.map((i) => (
                <span key={i.variantId} className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full bg-cream ring-2 ring-white">
                  {i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-contain p-1" />}
                </span>
              ))}
            </div>
            <div className="flex flex-1 flex-col p-4 pt-3">
              <h3 className="font-display text-xl font-extrabold leading-tight">{c.name}</h3>
              <p className="mt-1 text-base text-ink/70">{c.tagline}</p>
              <ul className="mt-3 space-y-0.5 text-sm text-ink/80">
                {c.items.map((i) => (
                  <li key={i.variantId}>{i.qty} × {i.name} <span className="text-ink/50">· 250 g</span></li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-ink/60">{kg(c.grams)} box · {c.packs} packs · box fee included</p>
              <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                <p>
                  <span className="font-display text-2xl font-extrabold">{formatINR(c.pricePaise)}</span>{" "}
                  <span className="text-base text-ink/50 line-through">{formatINR(c.mrpPaise)}</span>
                </p>
                <button
                  type="button"
                  onClick={() => add(c)}
                  className="inline-flex min-h-touch items-center gap-1.5 rounded-full bg-ink px-5 text-base font-semibold text-cream active:scale-95"
                >
                  {added === c.slug ? <><Check size={18} aria-hidden /> Added</> : <><Gift size={18} aria-hidden /> Add combo</>}
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
