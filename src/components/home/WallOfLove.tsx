import { CandyDecor } from "@/components/home/CandyDecor";
// DEMO reviews. Replace with verified-buyer reviews before launch.
const REVIEWS = [
  ["Divya", "Chennai", "The Mysore Pak melted just like my paati's."],
  ["Karthik", "Bengaluru", "Gifted the Petti to my team. Gone in ten minutes."],
  ["Meenakshi", "Coimbatore", "Real ghee smell the moment I opened the box."],
  ["Arjun", "Hyderabad", "Palkova reached me in two days and tasted fresh."],
  ["Lakshmi", "Madurai", "Halwa was glossy and not too sweet."],
  ["Naveen", "Salem", "Soft laddus and neat packing. Ordering again."],
];

export function WallOfLove() {
  return (
    <section data-monkey-perch aria-labelledby="love-title" className="scallop-b relative isolate bg-[#F8F6F1] px-4 py-14 text-ink [--scallop:#F8F6F1]">
      <CandyDecor seed={4} />
      <h2 id="love-title" className="mb-6 text-center text-[34px] font-extrabold lg:text-6xl">WALL OF LOVE</h2>
      <ul className="mx-auto grid max-w-screen-lg gap-3 lg:grid-cols-3">
        {REVIEWS.map(([name, town, text]) => (
          <li key={name} className="rounded-card bg-white p-5">
            <p className="text-lg">{text}</p>
            <p className="mt-4 flex items-center gap-3 font-semibold">
              <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-full bg-flavor-mysore font-display text-lg">{name[0]}</span>
              {name}, {town}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
