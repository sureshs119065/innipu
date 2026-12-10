"use client";

import Image from "next/image";
import { useState } from "react";
import { FLAVORS } from "@/lib/flavors";
import { rupees, showcaseFor } from "@/lib/showcase";
import { setStageFlavor, useStageFlavor } from "@/stores/stage";
import { TinCanvas } from "@/components/three/TinCanvas";

export function HeroStage() {
  const [ready, setReady] = useState(false);
  const slug = useStageFlavor();
  const item = showcaseFor(slug);

  return (
    <div data-hero-stage className="mx-auto w-full max-w-[960px]">
      <div role="img" aria-label={`${item.name}, INIPPU`} className="relative h-[min(46svh,380px)] w-full">
        <div className="absolute inset-x-1/4 bottom-3 h-10 rounded-[50%] bg-black/45 blur-2xl" />
        <div
          className={`absolute inset-0 flex items-center justify-center transition-opacity duration-500 ${
            ready ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          <div className="tin-float relative -mt-6 h-[115%] aspect-square">
            <Image key={item.slug} src={item.image} alt="" fill priority sizes="320px" className="object-contain drop-shadow-2xl" />
          </div>
        </div>
        <TinCanvas variant="stage" className="absolute inset-x-0 -top-16 bottom-0" onReady={() => setReady(true)} />
      </div>

      <p aria-live="polite" className="relative z-10 mb-1 text-center font-display text-lg font-bold text-cream drop-shadow">
        {item.name} <span className="text-flavor-mysore">· {rupees(item.pricePaise)}</span>
      </p>
      <div role="group" aria-label="Choose a sweet" className="relative z-10 flex justify-center gap-1.5">
        {FLAVORS.map((f) => {
          const p = showcaseFor(f.slug);
          const on = f.slug === slug;
          return (
            <button
              key={f.slug}
              type="button"
              aria-label={`Show ${p.name}`}
              aria-pressed={on}
              onClick={() => setStageFlavor(f.slug)}
              className="flex h-12 w-12 items-center justify-center"
            >
              <span
                style={{ backgroundColor: f.bg }}
                className={`relative h-10 w-10 overflow-hidden rounded-full border-2 transition-all duration-300 ${
                  on ? "scale-110 border-cream shadow-[0_0_18px_rgba(247,201,72,0.7)]" : "border-transparent opacity-70 hover:opacity-100"
                }`}
              >
                <Image src={p.image} alt="" fill sizes="40px" className="object-contain p-0.5" />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
