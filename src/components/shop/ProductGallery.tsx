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

  return (
    <div>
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
            className="relative flex aspect-square w-full shrink-0 snap-center items-center justify-center p-6 text-center text-ink"
            style={{ background: bg }}
          >
            {s.startsWith("photo-") && (
              <Image
                src={photos[Number(s.slice(6))]}
                alt={s === "photo-0" ? p.name : `${p.name}, photo ${Number(s.slice(6)) + 1}`}
                fill
                priority={s === "photo-0"}
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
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
  );
}
