"use client";

import { useEffect, useRef } from "react";

/** Counts up once when visible. No animation library, so it stays out of the main bundle. */
export function Counter({ to, suffix = "", label }: { to: number; suffix?: string; label: string }) {
  const num = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = num.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    el.textContent = "0";
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (t: number) => {
          const p = Math.min(1, (t - start) / 1600);
          el.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 3))));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.textContent = String(to);
    };
  }, [to]);

  return (
    <div className="rounded-card border border-white/25 bg-white/10 p-4 backdrop-blur-md">
      <p className="font-display text-[52px] font-extrabold leading-none text-flavor-mysore">
        <span ref={num}>{to}</span>
        {suffix}
      </p>
      <p className="mt-2 text-base text-cream">{label}</p>
    </div>
  );
}
