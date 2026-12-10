import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CategoryBrowser } from "@/components/shop/CategoryBrowser";
import { getCatalog } from "@/lib/shop/queries";
import { Hero } from "@/components/home/Hero";
import { SweetPopStrip } from "@/components/home/SweetPopStrip";
import { FlavorCarousel } from "@/components/home/FlavorCarousel";
import { StageAutoplay } from "@/components/home/StageAutoplay";
import { Lineup } from "@/components/home/Lineup";
import { MoodArc } from "@/components/home/MoodArc";
import { OriginBento } from "@/components/home/OriginBento";
import { Stats } from "@/components/home/Stats";
import { WallOfLove } from "@/components/home/WallOfLove";
import { Faq } from "@/components/home/Faq";
import { SHOWCASE } from "@/lib/showcase";
import { getShowcaseCards } from "@/lib/shop/showcase-data";

export const revalidate = 300;

export const metadata: Metadata = pageMeta(
  "South Indian sweets, made with real ghee",
  "Order Mysore Pak, Palkova, Halwa and Laddu online. Real ghee, loud flavor, delivered fresh.",
  "/",
);

const LINEUP = [
  "cashew-mysore-pak", "classic-palkova", "tirunelveli-halwa", "motichoor-laddu", "badam-halwa",
  "kesar-palkova", "dry-fruit-laddu", "mini-petti", "classic-petti", "mysore-pak-gift-tin",
];

export default async function HomePage() {
  const [catalog, stage, lineup] = await Promise.all([getCatalog(), getShowcaseCards(SHOWCASE.map((s) => s.slug)), getShowcaseCards(LINEUP)]);
  return (
    <div className="bg-night-950 text-cream">
      <StageAutoplay />
      <Hero />
      <SweetPopStrip />
      <div className="bg-cream px-4 py-10 text-ink">
        <div className="mx-auto max-w-screen-xl">
          <CategoryBrowser products={catalog} />
        </div>
      </div>
      <FlavorCarousel cards={stage} />
      <Lineup cards={lineup} />
      <MoodArc cards={stage} />
      <OriginBento />
      <Stats />
      <WallOfLove />
      <Faq />
    </div>
  );
}
