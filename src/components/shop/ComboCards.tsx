"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, ChevronRight, Gift } from "lucide-react";
import { useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { useCart } from "@/stores/cart";
import { formatINR } from "@/lib/format";
import type { Combo } from "@/lib/shop/combos";

const kg = (g: number) => (g >= 1000 ? `${g / 1000} kg` : `${g} g`);

export function ComboCards({ combos }: { combos: Combo[] }) {
  const addBox = useCart((s) => s.addBox);
  const [added, setAdded] = useState<string | null>(null);
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const open = combos.find((c) => c.slug === openSlug) ?? null;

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

  const addLabel = (c: Combo) =>
    added === c.slug ? <><Check size={18} aria-hidden /> Added</> : <><Gift size={18} aria-hidden /> Add combo</>;

  return (
    <section aria-labelledby="combo-h" className="mb-10">
      <h2 id="combo-h" className="font-display text-2xl font-extrabold">Ready-made combos</h2>
      <p className="mb-4 mt-1 text-base text-ink/70">Already packed and priced lower than buying each sweet alone. Tap a combo to see what is inside.</p>
      <ul className="grid gap-4 sm:grid-cols-2">
        {combos.map((c) => (
          <li key={c.slug} className="flex min-w-0 flex-col overflow-hidden rounded-card bg-white shadow-sm ring-1 ring-ink/10">
            <button
              type="button"
              onClick={() => setOpenSlug(c.slug)}
              aria-haspopup="dialog"
              aria-label={`View details of ${c.name}`}
              className="block w-full text-left"
            >
              <span className="flex items-center justify-between px-4 py-3 text-ink" style={{ background: c.color }}>
                <span className="text-sm font-semibold">{c.occasion}</span>
                <span className="rounded-full bg-ink px-2.5 py-0.5 text-xs font-semibold text-cream">{c.discountPct}% off</span>
              </span>
              <span className="flex -space-x-3 overflow-hidden px-4 pt-4" aria-hidden>
                {c.items.map((i) => (
                  <span key={i.variantId} className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-cream ring-2 ring-white sm:h-14 sm:w-14">
                    {i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-contain p-1" />}
                  </span>
                ))}
              </span>
              <span className="block px-4 pt-3">
                <span className="block font-display text-xl font-extrabold leading-tight">{c.name}</span>
                <span className="mt-1 block text-base text-ink/70">{c.tagline}</span>
                <span className="mt-2 inline-flex items-center gap-0.5 text-sm font-semibold text-silk-700">
                  View details <ChevronRight size={16} aria-hidden />
                </span>
              </span>
            </button>
            <div className="flex flex-1 flex-col px-4 pb-4 pt-2">
              <p className="text-sm text-ink/60">{kg(c.grams)} box · {c.packs} packs · box fee included</p>
              <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
                <p>
                  <span className="font-display text-2xl font-extrabold">{formatINR(c.pricePaise)}</span>{" "}
                  <span className="text-base text-ink/50 line-through">{formatINR(c.mrpPaise)}</span>
                </p>
                <button
                  type="button"
                  onClick={() => add(c)}
                  className="inline-flex min-h-touch items-center gap-1.5 rounded-full bg-ink px-5 text-base font-semibold text-cream active:scale-95"
                >
                  {addLabel(c)}
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <Sheet
        open={!!open}
        onClose={() => setOpenSlug(null)}
        title={open?.name ?? "Combo"}
        footer={
          open && (
            <div className="flex items-center justify-between gap-3">
              <p>
                <span className="font-display text-2xl font-extrabold">{formatINR(open.pricePaise)}</span>{" "}
                <span className="text-base text-ink/50 line-through">{formatINR(open.mrpPaise)}</span>
              </p>
              <button
                type="button"
                onClick={() => add(open)}
                className="inline-flex min-h-touch items-center gap-1.5 rounded-full bg-ink px-5 text-base font-semibold text-cream active:scale-95"
              >
                {addLabel(open)}
              </button>
            </div>
          )
        }
      >
        {open && (
          <div>
            <p className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold text-ink" style={{ background: open.color }}>
              {open.occasion} · {open.discountPct}% off
            </p>
            <p className="mt-3 text-base text-ink/80">{open.tagline}</p>
            <h3 className="mb-2 mt-5 font-display text-lg font-bold">What is inside</h3>
            <ul className="space-y-2">
              {open.items.map((i) => (
                <li key={i.variantId}>
                  <Link
                    href={`/shop/${i.productSlug}`}
                    className="flex items-center gap-3 rounded-2xl bg-white p-2.5 ring-1 ring-ink/10"
                  >
                    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-cream">
                      {i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-contain p-1" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-base font-bold leading-tight">{i.qty} × {i.name}</span>
                      <span className="block text-sm text-ink/60">250 g · {formatINR(i.unitPaise)}</span>
                    </span>
                    <ChevronRight size={18} aria-hidden className="shrink-0 text-ink/40" />
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-ink/60">{kg(open.grams)} box · {open.packs} packs · box fee included. GST included.</p>
          </div>
        )}
      </Sheet>
    </section>
  );
}
