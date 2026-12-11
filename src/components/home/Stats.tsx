import { Counter } from "./Counter";

// DEMO numbers. Replace with real figures before launch.
const STATS = [
  { to: 12, suffix: "", label: "partner sweet shops" },
  { to: 100, suffix: "%", label: "real ghee" },
  { to: 48, suffix: " h", label: "kitchen to doorstep" },
  { to: 5000, suffix: "+", label: "boxes sent home" },
];

export function Stats() {
  return (
    <section data-monkey-perch aria-labelledby="stats-title" className="bg-emerald-silk px-4 py-14 text-center">
      <p className="inline-block rounded-full border border-white/30 bg-white/10 px-4 py-1">About Mother Select</p>
      <h2 id="stats-title" className="mx-auto my-6 max-w-3xl text-[34px] font-extrabold lg:text-6xl">SMALL SHOPS. BIG, SWEET LEGACIES.</h2>
      <dl className="mx-auto grid max-w-screen-lg grid-cols-2 gap-3 lg:grid-cols-4">
        {STATS.map((s) => <Counter key={s.label} {...s} />)}
      </dl>
    </section>
  );
}
