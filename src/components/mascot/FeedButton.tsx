"use client";

import { useMonkey } from "@/stores/monkey";

/** Asks the monkey to come and eat this product. Does not touch the cart. Only shown when the 3D monkey is running. */
export function FeedButton({ slug, name }: { slug: string; name: string }) {
  const mode = useMonkey((s) => s.mode);
  if (mode !== "3d") return null;
  return (
    <button
      type="button"
      onClick={() => useMonkey.getState().feed(slug)}
      aria-label={`Feed the monkey: ${name}`}
      className="absolute left-2 top-2 z-10 flex h-11 w-11 items-center justify-center rounded-full border-2 border-ink bg-pop text-xl shadow-[0_3px_0_0_#0B1226] transition-transform active:scale-90"
    >
      <span aria-hidden>🐵</span>
    </button>
  );
}
