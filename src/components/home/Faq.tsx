import { CandyDecor } from "@/components/home/CandyDecor";
import { Plus } from "lucide-react";

const FAQS = [
  { q: "How long do the sweets stay fresh?", a: "Each product page lists its shelf life, from a few days for milk sweets to several weeks for ghee sweets. Store them in a cool, dry place." },
  { q: "Is it really made with ghee?", a: "Yes. Our partner shops use real ghee, never vanaspati. Ingredients and allergens are listed on every product." },
  { q: "How long does delivery take?", a: "Most pincodes receive orders in 2 to 5 days. We only accept orders that can reach you inside the sweet's shelf life." },
  { q: "Can I pay on delivery?", a: "Yes, cash on delivery is available on eligible pincodes. UPI and cards are faster and skip the handover." },
  { q: "Can I send a gift with a message?", a: "Yes. Build a gift box, add a note at checkout and ship it to any address. The price stays off the parcel." },
  { q: "What if something arrives damaged?", a: "Send us a photo within 48 hours of delivery and we will replace the item or refund you." },
];

export function Faq() {
  return (
    <section id="faq" data-monkey-perch aria-labelledby="faq-title" className="relative isolate bg-[#FBE3E4] px-5 py-14 text-ink">
      <CandyDecor seed={0} />
      <h2 id="faq-title" className="mb-6 text-center text-[34px] font-extrabold lg:text-6xl">
        FAQ
      </h2>
      <div className="mx-auto max-w-3xl space-y-3">
        {FAQS.map((f) => (
          <details key={f.q} className="group rounded-[24px] bg-white px-5">
            <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 py-3 font-display text-lg font-bold uppercase [&::-webkit-details-marker]:hidden">
              {f.q}
              <Plus aria-hidden className="shrink-0 transition-transform group-open:rotate-45" />
            </summary>
            <p className="pb-5 text-base">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
