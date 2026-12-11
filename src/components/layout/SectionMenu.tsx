"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Briefcase,
  CalendarHeart,
  Gift,
  Headphones,
  Info,
  Menu,
  Store,
  X,
  type LucideIcon,
} from "lucide-react";
import { FESTIVALS } from "@/lib/festivals";
import { waLink } from "@/lib/whatsapp";

type Card = { title: string; href: string; image: string; bg: string; external?: boolean };
type Cat = { id: string; label: string; Icon: LucideIcon; cards: Card[] };

const P = "/images/products/";
const wa = waLink("Hi INIPPU, I want to ask about corporate gifting.");

const CATS: Cat[] = [
  {
    id: "shop",
    label: "Shop All",
    Icon: Store,
    cards: [
      { title: "All Sweets", href: "/shop", image: `${P}classic-petti.webp`, bg: "#FFF0CC" },
      { title: "Mysore Pak", href: "/shop?q=mysore", image: `${P}cashew-mysore-pak.webp`, bg: "#F7C948" },
      { title: "Palkova", href: "/shop?q=palkova", image: `${P}classic-palkova.webp`, bg: "#FFF0CC" },
      { title: "Halwa", href: "/shop?q=halwa", image: `${P}tirunelveli-halwa.webp`, bg: "#F4796B" },
      { title: "Laddu", href: "/shop?q=laddu", image: `${P}motichoor-laddu.webp`, bg: "#FF9F4A" },
    ],
  },
  {
    id: "combos",
    label: "Combos",
    Icon: Gift,
    cards: [
      { title: "Combos", href: "/gift-box", image: `${P}festive-petti.webp`, bg: "#FF9F4A" },
      { title: "Build Your Gift Box", href: "/gift-box", image: `${P}mini-petti.webp`, bg: "#5FD6A8" },
      { title: "Gift Tins", href: "/shop?q=petti", image: `${P}mysore-pak-gift-tin.webp`, bg: "#F7C948" },
    ],
  },
  {
    id: "festivals",
    label: "Festivals",
    Icon: CalendarHeart,
    cards: FESTIVALS.map((f, i) => ({
      title: f.name,
      href: `/collections/${f.slug}`,
      image: [`${P}kesar-palkova.webp`, `${P}tirunelveli-halwa.webp`, `${P}rava-laddu.webp`, `${P}kasi-halwa.webp`, `${P}badam-palkova.webp`][i % 5],
      bg: f.color,
    })),
  },
  {
    id: "corporate",
    label: "Corporate Gifting",
    Icon: Briefcase,
    cards: [
      wa
        ? { title: "Corporate Gifting", href: wa, image: `${P}classic-petti.webp`, bg: "#F4796B", external: true }
        : { title: "Corporate Gifting", href: "/gift-box", image: `${P}classic-petti.webp`, bg: "#F4796B" },
    ],
  },
  {
    id: "about",
    label: "About Us",
    Icon: Info,
    cards: [
      { title: "Our Story", href: "/#about", image: `${P}cashew-mysore-pak.webp`, bg: "#FFF0CC" },
      { title: "Our Flavors", href: "/#flavors", image: `${P}motichoor-laddu.webp`, bg: "#FF9F4A" },
      { title: "FAQ", href: "/#faq", image: `${P}date-palkova.webp`, bg: "#FBE3E4" },
    ],
  },
  {
    id: "support",
    label: "Support",
    Icon: Headphones,
    cards: [
      { title: "Shipping", href: "/policies/shipping", image: `${P}mini-petti.webp`, bg: "#5FD6A8" },
      { title: "Refunds", href: "/policies/refunds", image: `${P}kasi-halwa.webp`, bg: "#F4796B" },
      { title: "Privacy", href: "/policies/privacy", image: `${P}badam-halwa.webp`, bg: "#FFF0CC" },
      { title: "Terms", href: "/policies/terms", image: `${P}rava-laddu.webp`, bg: "#F7C948" },
      ...(wa ? [{ title: "Chat on WhatsApp", href: wa, image: `${P}classic-palkova.webp`, bg: "#5FD6A8", external: true }] : []),
    ],
  },
];

const DESKTOP_LINKS = ["Lineup", "Flavors", "About", "FAQ"];

export function SectionMenu() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(CATS[0].id);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, [open]);

  const cat = CATS.find((c) => c.id === active) ?? CATS[0];
  const close = () => setOpen(false);

  return (
    <nav aria-label="Sections" className="shrink-0">
      <button
        type="button"
        aria-label="Menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="flex h-11 w-11 items-center justify-center xl:hidden"
      >
        <Menu aria-hidden />
      </button>

      <ul className="hidden xl:flex">
        {DESKTOP_LINKS.map((l) => (
          <li key={l}>
            <Link href={`/#${l.toLowerCase()}`} className="flex min-h-touch items-center px-3 font-display text-lg font-bold">
              {l}
            </Link>
          </li>
        ))}
      </ul>

      <dialog
        ref={ref}
        aria-label="Menu"
        onClose={close}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-cream p-0 text-ink open:flex open:flex-col xl:hidden"
      >
        <div className="flex h-16 shrink-0 items-center justify-between bg-night-950 px-4 pt-safe-top text-cream">
          <span className="font-display text-[26px] font-extrabold tracking-tight text-flavor-mysore">INIPPU</span>
          <button type="button" aria-label="Close menu" onClick={close} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10">
            <X aria-hidden />
          </button>
        </div>

        <div className="flex min-h-0 flex-1">
          <ul role="tablist" aria-label="Categories" aria-orientation="vertical" className="w-[88px] shrink-0 overflow-y-auto overscroll-contain bg-white py-2">
            {CATS.map(({ id, label, Icon }) => {
              const on = id === active;
              return (
                <li key={id} role="presentation">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => setActive(id)}
                    className={`relative flex min-h-[76px] w-full flex-col items-center justify-center gap-1.5 px-1 py-2 text-center text-xs font-medium leading-tight ${on ? "text-ink" : "text-ink/70"}`}
                  >
                    {on && <span aria-hidden className="absolute left-0 top-3 h-[calc(100%-24px)] w-1 rounded-r-full bg-silk-500" />}
                    <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${on ? "bg-silk-400/25" : "bg-ink/5"}`}>
                      <Icon size={24} aria-hidden strokeWidth={on ? 2.4 : 1.8} />
                    </span>
                    <span className={on ? "font-semibold" : ""}>{label}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div role="tabpanel" aria-label={cat.label} className="min-w-0 flex-1 overflow-y-auto overscroll-contain bg-cream p-3 pb-[max(16px,env(safe-area-inset-bottom))]">
            <ul className="space-y-3">
              {cat.cards.map((c) => (
                <li key={c.title} className="min-w-0 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-ink/10">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="min-w-0 flex-1 font-display text-lg font-bold leading-tight">{c.title}</h3>
                    <Link
                      href={c.href}
                      onClick={close}
                      {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="shrink-0 rounded-full bg-[#2fb3c0] px-4 py-2 text-sm font-semibold text-white"
                    >
                      View All
                    </Link>
                  </div>
                  <Link
                    href={c.href}
                    onClick={close}
                    {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    tabIndex={-1}
                    aria-hidden
                    className="relative mt-2 block aspect-[16/8] overflow-hidden rounded-xl"
                    style={{ background: c.bg }}
                  >
                    <Image src={c.image} alt="" fill sizes="(max-width: 640px) 70vw, 400px" className="object-contain p-2 drop-shadow-[0_8px_8px_rgba(0,0,0,0.2)]" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </dialog>
    </nav>
  );
}
