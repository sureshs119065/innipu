const PARTNERS = ["Kovai Kitchens", "Madurai Maami", "Nellai Halwa Co.", "Mysuru Ghee House", "Srivi Palkova"];

export function PartnerLogos() {
  return (
    <ul aria-label="Our partner sweet shops" className="mx-3 flex flex-wrap justify-center gap-x-4 gap-y-1 rounded-full border border-white/25 bg-white/10 px-5 py-3 font-display text-sm font-bold backdrop-blur-md lg:mx-auto lg:gap-x-10 lg:text-lg">
      {PARTNERS.map((p) => <li key={p}>{p}</li>)}
    </ul>
  );
}
