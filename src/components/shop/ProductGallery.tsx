"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { SweetArt } from "@/components/home/SweetArt";
import { FLAVORS } from "@/lib/flavors";
import type { Product } from "@/types/shop";

export function ProductGallery({ product: p }: { product: Product }) {
  const flavor = FLAVORS.find((f) => f.slug === p.flavor);
  const bg = flavor?.bg ?? "#FFF0CC";
  const photos = [p.imageUrl, ...(p.gallery ?? [])].filter((u): u is string => Boolean(u));
  const slides: string[] = [
    ...(photos.length ? photos.map((_, n) => `photo-${n}`) : ["main"]),
    ...(p.town ? ["origin"] : []),
    "fresh",
  ];
  const ref = useRef<HTMLUListElement>(null);
  const [i, setI] = useState(0);

  const go = (n: number) => {
    const el = ref.current;
    if (el) el.scrollTo({ left: n * el.clientWidth, behavior: "smooth" });
    setI(n);
  };
  const label = (s: string) => (s === "origin" ? "Made in" : s === "fresh" ? "Fresh" : "");

  return (
    <div className="flex gap-3">
      <div className="no-scrollbar flex w-14 shrink-0 flex-col gap-2 overflow-y-auto sm:w-16" role="tablist" aria-label="Product photos">
        {slides.map((s, n) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={n === i}
            aria-label={`Show photo ${n + 1}`}
            onClick={() => go(n)}
            className={`relative aspect-square w-full shrink-0 overflow-hidden rounded-xl ring-2 transition ${n === i ? "ring-silk-700" : "ring-ink/10 opacity-80"}`}
            style={{ background: bg }}
          >
            {s.startsWith("photo-") ? (
              <Image src={photos[Number(s.slice(6))]} alt="" fill sizes="64px" className="object-contain" />
            ) : s === "main" ? (
              <SweetArt slug={flavor?.slug ?? "petti"} accent={flavor?.accent ?? "#E0B35C"} className="h-full w-full p-1" />
            ) : (
              <span className="flex h-full items-center justify-center text-[10px] font-bold leading-tight">{label(s)}</span>
            )}
          </button>
        ))}
      </div>
      <div className="min-w-0 flex-1">
      <ul
        ref={ref}
        aria-label={`${p.name} gallery`}
        onScroll={(e) => {
          const el = e.currentTarget;
          setI(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-card"
      >
        {slides.map((s) => (
          <li
            key={s}
            className="relative flex aspect-square w-full shrink-0 snap-center items-center justify-center p-3 text-center text-ink"
            style={{ background: bg }}
          >
            {s.startsWith("photo-") && (
              <Image
                src={photos[Number(s.slice(6))]}
                alt={s === "photo-0" ? p.name : `${p.name}, photo ${Number(s.slice(6)) + 1}`}
                fill
                priority={s === "photo-0"}
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-contain"
              />
            )}
            {s === "main" && <SweetArt slug={flavor?.slug ?? "petti"} accent={flavor?.accent ?? "#E0B35C"} className="h-44 w-auto" />}
            {s === "origin" && (
              <div>
                <p className="text-base font-medium">Made in</p>
                <p className="font-display text-4xl font-extrabold">{p.town}</p>
                {p.originShop && <p className="mt-2 text-base font-medium">by {p.originShop}</p>}
              </div>
            )}
            {s === "fresh" && (
              <div>
                <p className="text-base font-medium">Best within</p>
                <p className="font-display text-5xl font-extrabold">{p.shelfLifeDays} days</p>
                <p className="mt-2 text-base font-medium">of making. Batch dates on every pack.</p>
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-3 flex justify-center gap-2" aria-hidden>
        {slides.map((s, n) => (
          <span key={s} className={`h-2 rounded-full transition-all ${n === i ? "w-6 bg-silk-700" : "w-2 bg-ink/30"}`} />
        ))}
      </div>
      </div>
    </div>
  );
}
