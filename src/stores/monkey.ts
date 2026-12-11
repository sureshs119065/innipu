import { create } from "zustand";

/** off: not decided yet (SSR). static: small 2D fallback. 3d: full roaming WebGL monkey. */
export type MonkeyMode = "off" | "static" | "3d";

type MonkeyState = {
  mode: MonkeyMode;
  setMode: (mode: MonkeyMode) => void;
  eaten: number;
  addEaten: () => number;
  /** Product slug the visitor asked the monkey to eat (read by the scene when it is idle). */
  feedSlug: string | null;
  feed: (slug: string) => void;
  clearFeed: () => void;
  tapN: number;
  tap: () => void;
};

// Deliberately separate from the cart store: feeding the monkey never touches the cart or analytics.
export const useMonkey = create<MonkeyState>((set, get) => ({
  mode: "off",
  setMode: (mode) => set({ mode }),
  eaten: 0,
  addEaten: () => {
    const eaten = get().eaten + 1;
    set({ eaten });
    return eaten;
  },
  feedSlug: null,
  feed: (slug) => set({ feedSlug: slug }),
  clearFeed: () => set({ feedSlug: null }),
  tapN: 0,
  tap: () => set((s) => ({ tapN: s.tapN + 1 })),
}));
