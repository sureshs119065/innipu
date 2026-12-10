import Link from "next/link";

const LINKS = [
  ["/shop", "All sweets"], ["/gift-box", "Gift box"], ["/policies/shipping", "Shipping"],
  ["/policies/refunds", "Refunds"], ["/policies/privacy", "Privacy"], ["/policies/terms", "Terms"],
];

export function Footer() {
  const fssai = process.env.NEXT_PUBLIC_FSSAI_NUMBER || "pending";
  return (
    <footer className="bg-emerald-silk overflow-hidden px-5 pt-12 text-center text-cream">
      <nav aria-label="Footer">
        <ul className="flex flex-wrap justify-center gap-x-6">
          {LINKS.map(([href, label]) => <li key={href}><Link href={href} className="flex min-h-touch items-center">{label}</Link></li>)}
        </ul>
      </nav>
      <p className="mt-6">FSSAI licence no. {fssai}</p>
      <p className="mt-1">© {new Date().getFullYear()} INIPPU</p>
      <p aria-hidden className="mt-6 select-none pb-2 font-display text-[27vw] font-extrabold leading-[0.85] text-white">INIPPU</p>
    </footer>
  );
}
