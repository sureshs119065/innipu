"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { STAGE, stageIndex } from "@/lib/home-stage";
import { setStageFlavor, useStageFlavor } from "@/stores/stage";

/**
 * Cover-flow / ring of the five star products, built with plain CSS 3D transforms.
 * No WebGL and no 3D library, so it paints instantly, runs on any phone or laptop and only the
 * centre product animates. Swipe or drag to change product, or click a side product.
 * Tapping the centre product opens its page to buy it.
 *  - "stage": big centre product with smaller ones either side (hero).
 *  - "ring": products sit on a circle that turns (colour carousel).
 */
export type StageFlowVariant = "stage" | "ring";

const N = STAGE.length;
const HALF = Math.floor(N / 2);
const STEP = (Math.PI * 2) / N;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** Signed distance of product i from the centre, wrapped so the row loops (-2..2 for five products). */
const offset = (i: number, active: number) => ((((i - active + HALF) % N) + N) % N) - HALF;

function place(o: number, variant: StageFlowVariant) {
  const a = Math.abs(o);
  if (variant === "stage") {
    const near = Math.min(a, 1);
    return {
      x: Math.sign(o) * (near * 65 + Math.max(a - 1, 0) * 23),
      y: 0,
      scale: 1 - 0.38 * near - 0.08 * Math.max(0, Math.min(a, 2) - 1),
      opacity: (1 - 0.4 * near) * clamp((2.4 - a) / 0.6, 0, 1),
      rot: -clamp(o, -1, 1) * 37,
      z: 10 - Math.round(a * 3),
    };
  }
  const th = o * STEP;
  const front = (Math.cos(th) + 1) / 2;
  return {
    x: Math.sin(th) * 70,
    y: -(1 - front) * 8,
    scale: 0.5 + 0.5 * front ** 1.5,
    opacity: 0.25 + 0.75 * front ** 2,
    rot: -th * 0.55 * (180 / Math.PI),
    z: Math.round(front * 10),
  };
}

export function StageFlow({ variant = "stage", className = "absolute inset-0" }: { variant?: StageFlowVariant; className?: string }) {
  const slug = useStageFlavor();
  const active = stageIndex(slug);
  const prev = useRef(active);
  const tilt = useRef<HTMLDivElement>(null);
  const drag = useRef({ x: 0, moved: false });

  // Remember where each product was, so one that loops round the back jumps instead of flying across the middle.
  useEffect(() => {
    prev.current = active;
  }, [active]);

  const go = (k: number) => setStageFlavor(STAGE[((k % N) + N) % N].slug);
  const isStage = variant === "stage";

  return (
    <div
      className={`${className} select-none [perspective:1200px]`}
      style={{ touchAction: "pan-y" }}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, moved: false };
      }}
      // A swipe here must not also reach the carousel section, which would skip two products.
      onTouchEnd={(e) => e.stopPropagation()}
      onPointerMove={(e) => {
        // Gentle parallax tilt that follows the mouse. Written straight to the element, so React does not re-render.
        if (e.pointerType !== "mouse" || !tilt.current) return;
        const r = e.currentTarget.getBoundingClientRect();
        tilt.current.style.setProperty("--px", String(clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1)));
        tilt.current.style.setProperty("--py", String(clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1)));
      }}
      onPointerLeave={() => {
        tilt.current?.style.setProperty("--px", "0");
        tilt.current?.style.setProperty("--py", "0");
      }}
      onPointerUp={(e) => {
        const d = e.clientX - drag.current.x;
        if (Math.abs(d) > 40) {
          drag.current.moved = true;
          go(active + (d < 0 ? 1 : -1));
        }
      }}
    >
      {isStage && (
        <>
          <div aria-hidden className="pointer-events-none absolute inset-x-[8%] inset-y-[6%] rounded-full bg-[radial-gradient(closest-side,rgba(255,214,110,0.32),transparent)]" />
          <div aria-hidden className="pointer-events-none absolute inset-x-[28%] bottom-[10%] h-[7%] rounded-[50%] bg-[rgba(247,201,72,0.5)] blur-xl" />
        </>
      )}
      <div ref={tilt} className="stage-tilt pointer-events-none absolute inset-0 [transform-style:preserve-3d]">
        {STAGE.map((p, i) => {
          const o = offset(i, active);
          const t = place(o, variant);
          const on = o === 0;
          const jumped = Math.abs(o - offset(i, prev.current)) > HALF + 0.5;
          const lift = isStage ? "translateY(-24px) " : "";
          return (
            <div
              key={p.slug}
              onClick={() => {
                if (!on && !drag.current.moved) go(i);
              }}
              style={{
                transform: `translate(-50%, -50%) ${lift}translate3d(${t.x}%, ${t.y}%, 0) rotateY(${t.rot}deg) scale(${t.scale})`,
                opacity: t.opacity,
                zIndex: t.z,
                transition: jumped ? "none" : "transform 700ms cubic-bezier(0.2,0.8,0.2,1), opacity 500ms ease",
              }}
              className={`pointer-events-auto absolute left-1/2 top-1/2 aspect-square will-change-transform [transform-style:preserve-3d] ${
                isStage ? "h-[115%]" : "h-[96%]"
              } ${on ? "" : "cursor-pointer max-md:!pointer-events-none max-md:!opacity-0"}`}
            >
              <div className={`h-full w-full [transform-style:preserve-3d] ${on ? "stage-spin" : ""}`}>
                <div className={`relative h-full w-full [transform-style:preserve-3d] ${on ? "stage-swing" : ""}`}>
                  <Image
                    src={p.texture}
                    alt=""
                    fill
                    unoptimized
                    draggable={false}
                    priority={i === 0}
                    loading="eager"
                    fetchPriority={i === 0 ? "high" : "low"}
                    sizes="440px"
                    className="object-contain drop-shadow-2xl"
                  />
                  {on && (
                    <Link
                      href={`/shop/${p.slug}`}
                      aria-label={`Buy ${p.name}`}
                      draggable={false}
                      onClick={(e) => {
                        // A mouse swipe ends in a click too: do not open the page for it.
                        if (drag.current.moved && e.detail !== 0) e.preventDefault();
                      }}
                      className="absolute inset-x-[6%] inset-y-[12%] rounded-3xl"
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
