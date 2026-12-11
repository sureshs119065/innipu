import { CandyDecor } from "@/components/home/CandyDecor";
import { ShowcaseCard, type CardData } from "@/components/showcase/ShowcaseCard";

export function Lineup({ cards }: { cards: CardData[] }) {
  if (!cards.length) return null;
  return (
    <section id="lineup" data-monkey-perch aria-labelledby="lineup-title" className="scallop-b relative isolate bg-cream px-3 py-14 text-ink lg:px-8">
      <CandyDecor seed={1} />
      <h2 id="lineup-title" className="mb-8 text-center text-[34px] font-extrabold lg:text-6xl">CHOOSE YOUR * SWEET LINEUP</h2>
      <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5 lg:gap-4">
        {cards.map((c, k) => (
          <li key={c.slug} className="min-w-0">
            <ShowcaseCard d={c} priority={k < 2} compact />
          </li>
        ))}
      </ul>
    </section>
  );
}
