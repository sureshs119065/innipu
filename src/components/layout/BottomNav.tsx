"use client";

import { T } from "@/components/i18n/T";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Store, Gift, ShoppingBag, User } from "lucide-react";
import { selectCount, useCart } from "@/stores/cart";

const LINKS = [
  { href: "/", label: "Home", ta: "முகப்பு", Icon: Home },
  { href: "/shop", label: "Shop", ta: "கடை", Icon: Store },
  { href: "/gift-box", label: "Gift Box", ta: "பரிசு", Icon: Gift },
] as const;

const ACCOUNT = { href: "/account", label: "Account", ta: "கணக்கு", Icon: User } as const;

const itemClass = "flex h-full min-h-touch min-w-touch w-full flex-col items-center justify-center gap-0.5 text-ink";

function Pill({ active, children }: { active: boolean; children: React.ReactNode }) {
  return (
    <span
      className={`relative flex h-8 w-14 items-center justify-center rounded-full transition-colors ${
        active ? "bg-silk-400" : "bg-transparent"
      }`}
    >
      {children}
    </span>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const count = useCart(selectCount);
  const setOpen = useCart((s) => s.setOpen);
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const link = ({ href, label, ta, Icon }: { href: string; label: string; ta: string; Icon: typeof Home }) => {
    const active = isActive(href);
    return (
      <li key={href} className="min-w-0">
        <Link href={href} aria-current={active ? "page" : undefined} className={itemClass}>
          <Pill active={active}>
            <Icon size={22} aria-hidden strokeWidth={active ? 2.6 : 2} />
          </Pill>
          <span className={`text-xs leading-none ${active ? "font-semibold" : "font-medium"}`}><T en={label} ta={ta} /></span>
        </Link>
      </li>
    );
  };

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-cream/95 pb-safe-bottom backdrop-blur-md lg:hidden"
    >
      <ul className="mx-auto grid h-[72px] max-w-screen-sm grid-cols-5">
        {LINKS.map(link)}
        <li className="min-w-0">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-label={count > 0 ? `Cart, ${count} items` : "Cart"}
            className={itemClass}
          >
            <Pill active={false}>
              <ShoppingBag size={22} aria-hidden strokeWidth={2} />
              {count > 0 && (
                <span
                  aria-hidden
                  className="absolute right-2 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#B93A2C] px-1 text-xs font-bold text-white"
                >
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </Pill>
            <span className="text-xs font-medium leading-none"><T en="Cart" ta="கூடை" /></span>
          </button>
        </li>
        {link(ACCOUNT)}
      </ul>
    </nav>
  );
}
