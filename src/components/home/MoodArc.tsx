"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { STAGE } from "@/lib/home-stage";
import { discountPct, rupees } from "@/lib/showcase";
import type { CardData } from "@/components/showcase/ShowcaseCard";


export function MoodArc({ cards }: { cards: CardData[] }) {
  const router = useRouter();
  const [i, setI] = useState(2);
  const x = useRef(0);
  const items = STAGE.map((f) => ({ f, c: cards.find((c) => c.slug === f.slug)! })).filter((v) => v.c);
  const go = (k: number) => setI(Math.max(0, Math.min(items.length - 1, k)));
  const cur = items[i];

  return (
    <section data-monkey-perch aria-labelledby="mood-title" className="forest relative isolate overflow-hidden px-3 py-14">
      <div aria-hidden className="trees -z-10" />
      <h2 id="mood-title" className="text-center text-[34px] font-extrabold lg:text-6xl">ONE SWEET PER MOOD.</h2>
      <div
        className="mood-stage relative mx-auto h-80 max-w-3xl touch-pan-y"
        onPointerDown={(e) => (x.current = e.clientX)}
        onPointerUp={(e) => {
          const d = e.clientX - x.current;
          if (Math.abs(d) > 40) go(i + (d < 0 ? 1 : -1));
        }}
      >
        {items.map(({ f, c }, k) => {
          const o = k - i;
          const a = Math.abs(o);
          return (
            <button
              key={f.slug}
              type="button"
              aria-label={`${f.mood}: ${c.name}`}
              aria-pressed={!o}
              onClick={(e) => {
                if (e.detail !== 0 && Math.abs(e.clientX - x.current) > 40) return; // end of a swipe
                if (o) go(k);
                else router.push(`/shop/${c.slug}`);
              }}
              style={{
                left: `calc(50% + ${o * 21}% - 90px)`,
                top: 50 + a * a * 12,
                transform: `translateZ(${-a * 140}px) rotateY(${-o * 28}deg) scale(${o ? 0.78 : 1.15})`,
                filter: o ? `brightness(${1 - a * 0.18}) saturate(.85)` : `drop-shadow(0 0 40px ${f.bg})`,
                zIndex: 10 - a,
              }}
              className="absolute h-[180px] w-[180px] transition-all duration-700 ease-[cubic-bezier(.2,.8,.2,1)]"
            >
              <Image src={c.image} alt="" fill sizes="200px" className={`object-contain drop-shadow-2xl ${o ? "" : "tin-float"}`} />
            </button>
          );
        })}
      </div>
      {cur && (
        <div aria-live="polite" className="mx-auto flex max-w-md items-center gap-3 rounded-full bg-cream py-3 pl-6 pr-3 text-ink">
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-extrabold leading-tight">{cur.f.mood}: {cur.c.name}</p>
            <p className="text-sm">
              <b>{rupees(cur.c.pricePaise)}</b>
              {discountPct(cur.c.pricePaise, cur.c.mrpPaise) > 0 && (
                <span className="ml-2 font-semibold text-green-700">-{discountPct(cur.c.pricePaise, cur.c.mrpPaise)}%</span>
              )}
            </p>
          </div>
          <Link href={`/shop/${cur.c.slug}`} className="rounded-full bg-ink px-5 py-3 font-semibold text-cream">View</Link>
        </div>
      )}
      <div aria-hidden className="mt-3 flex justify-center gap-2">
        {items.map(({ f }, k) => <span key={f.slug} className={`h-2 rounded-full bg-cream transition-all ${k === i ? "w-6" : "w-2 opacity-40"}`} />)}
      </div>
    </section>
  );
}
