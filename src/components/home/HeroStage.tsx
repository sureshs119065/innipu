"use client";

import Image from "next/image";
import { STAGE, stageItem } from "@/lib/home-stage";
import { rupees } from "@/lib/showcase";
import { setStageFlavor, useStageFlavor } from "@/stores/stage";
import { StageFlow } from "./StageFlow";
import type { CardData } from "@/components/showcase/ShowcaseCard";

export function HeroStage({ cards = [] }: { cards?: CardData[] }) {
  const slug = useStageFlavor();
  const item = stageItem(slug);
  const live = cards.find((c) => c.slug === item.slug);
  const name = live?.name ?? item.name;
  const price = live?.pricePaise || item.pricePaise;

  return (
    <div data-hero-stage className="mx-auto w-full max-w-[960px]">
      <div role="group" data-monkey-food={item.slug} data-monkey-img={item.texture} aria-label={`${name}, Mother Select`} className="relative h-[min(46svh,380px)] w-full">
        <div className="absolute inset-x-1/4 bottom-3 h-10 rounded-[50%] bg-black/45 blur-2xl" />
        <StageFlow variant="stage" className="absolute inset-0" />
      </div>

      <p aria-live="polite" className="relative z-10 mb-1 text-center font-display text-lg font-bold text-cream drop-shadow">
        {name} <span className="text-flavor-mysore">· {rupees(price)}</span>
      </p>
      <div role="group" aria-label="Choose a sweet" className="relative z-10 flex justify-center gap-1.5">
        {STAGE.map((p) => {
          const on = p.slug === item.slug;
          return (
            <button
              key={p.slug}
              type="button"
              aria-label={`Show ${p.name}`}
              aria-pressed={on}
              onClick={() => setStageFlavor(p.slug)}
              className="flex h-12 w-12 items-center justify-center"
            >
              <span
                style={{ backgroundColor: p.bg }}
                className={`relative h-10 w-10 overflow-hidden rounded-full border-2 transition-all duration-300 ${
                  on ? "scale-110 border-cream shadow-[0_0_18px_rgba(247,201,72,0.7)]" : "border-transparent opacity-70 hover:opacity-100"
                }`}
              >
                <Image src={p.thumb} alt="" fill unoptimized sizes="40px" className="object-contain p-0.5" />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
