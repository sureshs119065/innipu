"use client";

import { T } from "@/components/i18n/T";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { selectCount, useCart } from "@/stores/cart";

const LINKS = [
  { href: "/shop", label: "Shop", ta: "கடை" },
  { href: "/gift-box", label: "Gift Box", ta: "பரிசு பெட்டி" },
  { href: "/account", label: "Account", ta: "கணக்கு" },
] as const;

export function DesktopNav() {
  const pathname = usePathname();
  const count = useCart(selectCount);
  const setOpen = useCart((s) => s.setOpen);
  return (
    <nav aria-label="Primary" className="hidden lg:block">
      <ul className="flex items-center gap-1">
        {LINKS.map(({ href, label, ta }) => {
          const active = pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-touch items-center rounded-full px-4 font-display text-lg font-bold ${active ? "bg-silk-400 text-ink" : "text-cream hover:bg-white/10"}`}
              >
                <T en={label} ta={ta} />
              </Link>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-label={count > 0 ? `Cart, ${count} items` : "Cart"}
            className="ml-1 flex min-h-touch items-center gap-2 rounded-full bg-flavor-mysore px-5 font-display text-lg font-bold text-ink"
          >
            <ShoppingBag size={20} aria-hidden /> Cart{count > 0 ? ` (${count > 99 ? "99+" : count})` : ""}
          </button>
        </li>
      </ul>
    </nav>
  );
}
