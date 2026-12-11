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
import type { MenuCat } from "@/lib/shop/menu";
import { BrandLogo } from "./BrandLogo";

const ICONS: Record<MenuCat["id"], LucideIcon> = {
  shop: Store,
  combos: Gift,
  festivals: CalendarHeart,
  corporate: Briefcase,
  about: Info,
  support: Headphones,
};

const DESKTOP_LINKS = ["Lineup", "Flavors", "About", "FAQ"];

export function SectionMenu({ cats: CATS }: { cats: MenuCat[] }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<MenuCat["id"]>(CATS[0]?.id ?? "shop");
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
  if (!cat) return null;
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
          <span className="flex items-center gap-2 font-display text-[22px] font-extrabold tracking-tight text-white">
            <BrandLogo size={44} />
            Mother Select
          </span>
          <button type="button" aria-label="Close menu" onClick={close} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10">
            <X aria-hidden />
          </button>
        </div>

        <div className="flex min-h-0 flex-1">
          <ul role="tablist" aria-label="Categories" aria-orientation="vertical" className="w-[88px] shrink-0 overflow-y-auto overscroll-contain bg-white py-2">
            {CATS.map(({ id, label }) => {
              const Icon = ICONS[id];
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
                <li key={`${c.title}-${c.href}`} className="min-w-0 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-ink/10">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="min-w-0 flex-1 font-display text-lg font-bold leading-tight">{c.title}</h3>
                    <Link
                      href={c.href}
                      onClick={close}
                      {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="shrink-0 rounded-full border-2 border-ink bg-salmon px-4 py-2 text-sm font-semibold text-ink"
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
