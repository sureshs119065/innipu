import Image from "next/image";
import Link from "next/link";

export function OriginBento() {
  return (
    <section id="about" aria-labelledby="origin-title" className="bg-cream px-4 py-14 text-ink">
      <h2 id="origin-title" className="mb-6 text-center text-[34px] font-extrabold lg:text-6xl">ORIGIN FIRST.</h2>
      <div className="mx-auto grid max-w-screen-lg grid-cols-2 gap-3 lg:grid-cols-3">
        <div className="relative row-span-2 min-h-[380px] overflow-hidden rounded-card border-8 border-silk-900">
          <Image src="/images/mysore-macro.webp" alt="Close-up of Mysore Pak pieces" fill sizes="(min-width:1024px) 33vw, 50vw" className="origin-[20%_68%] scale-[2.2] object-cover" />
        </div>
        <div className="rounded-card bg-[#EADBC0] p-4 lg:col-span-2">
          <h3 className="text-2xl font-extrabold">Every box names its town.</h3>
          <ul className="mt-3 flex flex-wrap gap-2 text-sm font-semibold">
            {["Mysuru", "Srivilliputhur", "Tirunelveli", "Small batch"].map((t) => <li key={t} className="rounded-full border border-ink/40 px-3 py-1">{t}</li>)}
          </ul>
        </div>
        <div className="rounded-card bg-white p-4">
          <p className="font-display text-4xl font-extrabold">01</p>
          <h3 className="text-xl font-extrabold">REAL GHEE</h3>
        </div>
        <Link href="/#faq" className="col-span-2 flex min-h-[100px] items-center justify-center rounded-card bg-silk-700 font-display text-xl font-extrabold text-cream lg:col-span-1">READ THE STORY</Link>
      </div>
    </section>
  );
}
