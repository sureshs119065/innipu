import { Marquee } from "./Marquee";

export function SalmonTicker() {
  return (
    <div className="bg-salmon py-2 text-ink">
      <Marquee text="250 G PACKS · GIFT TINS · BATCHED FRESH" className="font-display text-xl font-bold" sep="✦" />
    </div>
  );
}
