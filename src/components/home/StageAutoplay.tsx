"use client";

import { useEffect, useRef, useState } from "react";
import { FLAVORS } from "@/lib/flavors";
import { STAGE_DELAY, setStageFlavor, setStagePaused, useStageFlavor } from "@/stores/stage";

const STAGES = "[data-hero-stage], #flavors";

// One timer drives both the hero stage and the flavor carousel (they share the stage store):
// each product gets STAGE_DELAY ms, then the stage swipes to the next. Renders nothing.
export function StageAutoplay() {
  const slug = useStageFlavor();
  const [inView, setInView] = useState(false);
  const [hold, setHold] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reduced, setReduced] = useState(false);

  const elapsed = useRef(0);
  const last = useRef(slug);
  const paused = hold || hidden || reduced || !inView;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    const vis = () => setHidden(document.hidden);
    sync();
    vis();
    mq.addEventListener("change", sync);
    document.addEventListener("visibilitychange", vis);

    // Only run while the hero or the carousel is actually on screen.
    const seen = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
        setInView(seen.size > 0);
      },
      { threshold: 0.35 },
    );
    document.querySelectorAll(STAGES).forEach((el) => io.observe(el));

    // Pause while the visitor is pressing or dragging the stage.
    const down = (e: PointerEvent) => {
      if ((e.target as Element | null)?.closest?.(STAGES)) setHold(true);
    };
    const up = () => setHold(false);
    document.addEventListener("pointerdown", down);
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", up);

    return () => {
      mq.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", vis);
      io.disconnect();
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", up);
    };
  }, []);

  useEffect(() => {
    setStagePaused(paused);
  }, [paused]);

  // Timer with remaining-time tracking so a pause resumes where it left off.
  useEffect(() => {
    if (last.current !== slug) {
      last.current = slug;
      elapsed.current = 0;
    }
    if (paused) return;
    const start = performance.now();
    const id = window.setTimeout(() => {
      const i = FLAVORS.findIndex((f) => f.slug === slug);
      setStageFlavor(FLAVORS[(i + 1) % FLAVORS.length].slug);
    }, Math.max(0, STAGE_DELAY - elapsed.current));
    return () => {
      window.clearTimeout(id);
      elapsed.current += performance.now() - start;
    };
  }, [slug, paused]);

  return null;
}
