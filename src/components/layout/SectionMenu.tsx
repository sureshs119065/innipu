"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";

const LINKS = ["Lineup", "Flavors", "About", "FAQ"];

export function SectionMenu() {
  const [open, setOpen] = useState(false);
  return (
    <nav aria-label="Sections" className="shrink-0">
      <button type="button" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)} className="flex h-11 w-11 items-center justify-center xl:hidden">
        {open ? <X aria-hidden /> : <Menu aria-hidden />}
      </button>
      <ul className={`${open ? "block" : "hidden"} absolute inset-x-0 top-full bg-night-950 text-cream p-4 xl:static xl:flex xl:bg-transparent xl:p-0`}>
        {LINKS.map((l) => (
          <li key={l}>
            <Link href={`/#${l.toLowerCase()}`} onClick={() => setOpen(false)} className="flex min-h-touch items-center px-3 font-display text-lg font-bold">{l}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
