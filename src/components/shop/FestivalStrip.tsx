import Link from "next/link";
import { FESTIVALS } from "@/lib/festivals";

export function FestivalStrip() {
  return (
    <section aria-labelledby="festival-heading" className="mt-6">
      <h2 id="festival-heading" className="mb-3 font-display text-2xl font-extrabold">
        Festival collections
      </h2>
      <ul className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
        {FESTIVALS.map((f) => (
          <li key={f.slug} className="shrink-0 snap-start">
            <Link
              href={`/collections/${f.slug}`}
              className="flex min-h-[88px] w-44 flex-col justify-between rounded-card p-4 text-ink"
              style={{ background: f.color }}
            >
              <span className="font-display text-xl font-extrabold leading-tight">{f.name}</span>
              <span className="text-sm font-medium">Shop the collection</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
