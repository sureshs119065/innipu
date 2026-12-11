import { useSyncExternalStore } from "react";
import { STAGE } from "@/lib/home-stage";

// The current home-page star, keyed by product slug (see src/lib/home-stage.ts).
type Slug = string;

// How long each product "performs" (3D swing) before the stage swipes to the next one.
export const STAGE_DELAY = 5000;

let current: Slug = STAGE[0].slug;
let paused = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((fn) => fn());
const subscribe = (cb: () => void) => {
  subs.add(cb);
  return () => {
    subs.delete(cb);
  };
};

export function setStageFlavor(slug: Slug) {
  if (slug === current) return;
  current = slug;
  emit();
}

export function setStagePaused(next: boolean) {
  if (next === paused) return;
  paused = next;
  emit();
}

export function useStageFlavor(): Slug {
  return useSyncExternalStore(subscribe, () => current, () => STAGE[0].slug);
}

// True while autoplay is on hold (user pressing/dragging, tab hidden, stage off-screen).
export function useStagePaused(): boolean {
  return useSyncExternalStore(subscribe, () => paused, () => true);
}
