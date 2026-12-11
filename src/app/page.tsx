import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CategoryBrowser } from "@/components/shop/CategoryBrowser";
import { getCatalog } from "@/lib/shop/queries";
import { CandyDecor } from "@/components/home/CandyDecor";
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
import { STAGE_SLUGS } from "@/lib/home-stage";
import { getShowcaseCards } from "@/lib/shop/showcase-data";

export const revalidate = 300;

export const metadata: Metadata = pageMeta(
  "Chikkis, candies and sweet balls",
  "Order Peanut Chikki, Sesame Chikki, Orange, Mint and Pan Candy, Kamarcut and more online. Packed fresh and delivered.",
  "/",
);

export default async function HomePage() {
  const catalog = await getCatalog();
  // The lineup shows every real product that is visible in the shop, so new products appear here automatically.
  const lineupSlugs = catalog.filter((p) => !p.isDemo).map((p) => p.slug);
  const [stage, lineup] = await Promise.all([getShowcaseCards(STAGE_SLUGS), getShowcaseCards(lineupSlugs)]);
  return (
    <div className="bg-night-950 text-cream">
      <StageAutoplay />
      <Hero cards={stage} />
      <SweetPopStrip />
      <div className="scallop-b relative isolate bg-cream px-4 py-10 text-ink">
        <CandyDecor seed={3} />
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
