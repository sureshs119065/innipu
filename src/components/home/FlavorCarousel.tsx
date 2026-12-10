"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { FLAVORS } from "@/lib/flavors";
import { STAGE_DELAY, setStageFlavor, useStagePaused, useStageFlavor } from "@/stores/stage";
import { TinCanvas } from "@/components/three/TinCanvas";
import { ShowcaseCard, type CardData } from "@/components/showcase/ShowcaseCard";

const SPLIT = [["MYSORE", "PAK"], ["PAL", "KOVA"], ["HAL", "WA"], ["LAD", "DU"], ["PET", "TI"]];
const word = "font-display text-[clamp(3.5rem,20vw,6rem)] font-extrabold leading-none lg:text-[9vw]";

export function FlavorCarousel({ cards }: { cards: CardData[] }) {
  const slug = useStageFlavor();
  const paused = useStagePaused();
  const i = Math.max(0, FLAVORS.findIndex((f) => f.slug === slug));
  const [ready, setReady] = useState(false);
  const x = useRef(0);
  const f = FLAVORS[i];
  const card = cards.find((c) => c.flavor === f.slug) ?? cards[i];
  const show = (k: number) => setStageFlavor(FLAVORS[(k + FLAVORS.length) % FLAVORS.length].slug);

  return (
    <section
      id="flavors"
      aria-roledescription="carousel"
      aria-label={`Flavors: ${f.name}`}
      style={{ backgroundColor: f.bg }}
      onTouchStart={(e) => (x.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const d = e.changedTouches[0].clientX - x.current;
        if (Math.abs(d) > 50) show(i + (d < 0 ? 1 : -1));
      }}
      className="screen flex flex-col justify-between gap-4 overflow-hidden p-5 text-ink transition-colors duration-700 lg:p-10"
    >
      <div className="my-auto grid items-center gap-4 lg:grid-cols-[1fr_minmax(0,1.3fr)_300px]">
        <div className="text-center lg:text-left">
          <p key={`a${i}`} className={`${word} split-left`}>{SPLIT[i][0]}</p>
          <p key={`b${i}`} className={`${word} split-right`}>{SPLIT[i][1]}</p>
          <p aria-live="polite" className="mx-auto mt-3 max-w-[30ch] text-lg font-medium lg:mx-0">{f.tagline}</p>
        </div>

        <div role="img" aria-label={card ? card.name : f.name} className="relative h-[44svh] w-full lg:h-[62svh]">
          {!ready && card && (
            <div className="tin-float absolute inset-[2%]">
              <Image src={card.image} alt="" fill sizes="400px" className="object-contain drop-shadow-2xl" />
            </div>
          )}
          <TinCanvas onReady={() => setReady(true)} />
        </div>

        {card && (
          <div key={card.slug} className="mx-auto w-full max-w-[300px] animate-[card-in_.5s_ease-out]">
            <ShowcaseCard d={card} />
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="flex flex-1 gap-2">
          {FLAVORS.map((v, k) => (
            <button key={v.slug} type="button" aria-label={`Show ${v.name}`} aria-current={k === i} onClick={() => show(k)} className="flex h-11 flex-1 items-center">
              <span className="relative h-1.5 w-full overflow-hidden rounded-full bg-ink/25">
                {k === i && (
                  <span
                    key={slug}
                    style={{ animationDuration: `${STAGE_DELAY}ms`, animationPlayState: paused ? "paused" : "running" }}
                    className="stage-bar absolute inset-0 rounded-full bg-ink"
                  />
                )}
              </span>
            </button>
          ))}
        </div>
        <a href="#lineup" className="pill-btn hidden bg-ink text-cream sm:inline-flex">See the lineup</a>
      </div>
    </section>
  );
}
