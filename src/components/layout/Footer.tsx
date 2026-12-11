import { T } from "@/components/i18n/T";
import { BUSINESS, fullAddress } from "@/lib/business";
import Link from "next/link";
import { BrandLogo } from "./BrandLogo";

const LINKS = [
  ["/shop", "All sweets", "அனைத்து இனிப்புகள்"], ["/gift-box", "Gift box", "பரிசு பெட்டி"],
  ["/sweets/mysore-pak-in-coimbatore", "Mysore Pak in Coimbatore", "கோயம்புத்தூரில் மைசூர் பாக்"],
  ["/sweets/deepavali-gifting", "Deepavali gifting", "தீபாவளி பரிசுகள்"],
  ["/track", "Track your order", "ஆர்டர் நிலை"], ["/policies/shipping", "Shipping", "அனுப்புதல்"], ["/policies/refunds", "Refunds", "பணம் திரும்பப் பெறுதல்"],
  ["/policies/privacy", "Privacy", "தனியுரிமை"], ["/policies/terms", "Terms", "விதிமுறைகள்"],
];

export function Footer() {
  const fssai = process.env.NEXT_PUBLIC_FSSAI_NUMBER || "pending";
  return (
    <footer className="bg-emerald-silk overflow-hidden px-5 pt-12 text-center text-cream">
      <div className="mb-6 flex justify-center"><BrandLogo size={112} /></div>
      <nav aria-label="Footer">
        <ul className="flex flex-wrap justify-center gap-x-6">
          {LINKS.map(([href, label, ta]) => <li key={href}><Link href={href} className="flex min-h-touch items-center"><T en={label} ta={ta} /></Link></li>)}
        </ul>
      </nav>
      {BUSINESS.street && (
        <div className="mx-auto mt-6 max-w-md">
          <address className="not-italic">{fullAddress}</address>
          {BUSINESS.hours && <p className="mt-1"><T en="Hours" ta="நேரம்" />: {BUSINESS.hours}</p>}
          {BUSINESS.phone && <a href={`tel:${BUSINESS.phone}`} className="inline-flex min-h-touch items-center">{BUSINESS.phone}</a>}
          <iframe
            title="Mother Select on Google Maps"
            src={`https://www.google.com/maps?q=${encodeURIComponent(fullAddress)}&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="mt-3 h-48 w-full rounded-card border-0"
          />
        </div>
      )}
      <p className="mt-6">FSSAI licence no. {fssai}</p>
      <p className="mt-1">© {new Date().getFullYear()} Mother Select</p>
      <p aria-hidden className="mt-6 select-none pb-2 font-display text-[15vw] font-extrabold leading-[0.9] text-white">Mother Select</p>
    </footer>
  );
}
