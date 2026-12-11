import { T } from "@/components/i18n/T";
import Link from "next/link";
import { Marquee } from "./Marquee";
import { HeroStage } from "./HeroStage";
import { PartnerLogos } from "./PartnerLogos";
import type { CardData } from "@/components/showcase/ShowcaseCard";

const big = "font-display font-extrabold leading-none text-[clamp(3.5rem,17vw,9rem)]";

export function Hero({ cards = [] }: { cards?: CardData[] }) {
  return (
    <section className="lake screen relative isolate flex flex-col justify-between gap-4 overflow-hidden py-5">
      <div aria-hidden className="peaks -z-10" />
      <div aria-hidden className="peaks mirror -z-10" />
      <div aria-hidden className="mist -z-10" />
      <h1 className="sr-only">Mother Select. Chikkis, candies and sweet balls, packed fresh.</h1>
      <div className="relative my-auto">
        <div className="absolute inset-x-0 top-1/2 z-0 -translate-y-1/2 space-y-2">
          <Marquee text="OPEN A BOX OF HOME" className={`${big} text-cream`} />
          <Marquee text="REAL GHEE, LOUD FLAVOR" reverse className={`${big} outline-text`} />
        </div>
        <div className="relative z-10"><HeroStage cards={cards} /></div>
      </div>
      <Link href="/shop" className="pill-btn z-10 self-center bg-flavor-mysore text-ink"><T en="Shop Now" ta="இப்போது வாங்க" /></Link>
      <PartnerLogos />
    </section>
  );
}
