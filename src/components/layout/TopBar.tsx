import { LangToggle } from "@/components/i18n/LangToggle";
import Link from "next/link";
import { Search } from "lucide-react";
import { DesktopNav } from "./DesktopNav";
import { SectionMenu } from "./SectionMenu";
import { BrandLogo } from "./BrandLogo";
import { getMenuData } from "@/lib/shop/menu";

export async function TopBar() {
  const menu = await getMenuData();
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-night-950/85 text-cream pt-safe-top backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-screen-xl items-center gap-3 px-4 lg:gap-6 lg:px-8">
        <Link
          href="/"
          aria-label="Mother Select home"
          className="flex min-h-touch shrink-0 items-center gap-2 font-display text-[22px] font-extrabold leading-none tracking-tight text-white lg:text-[26px]"
        >
          <BrandLogo size={48} priority />
          <span className="hidden sm:inline">Mother Select</span>
        </Link>
        <form action="/shop" method="get" role="search" className="relative min-w-0 flex-1 lg:max-w-md">
          <label htmlFor="top-search" className="sr-only">
            Search sweets
          </label>
          <input
            id="top-search"
            name="q"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder="Search sweets"
            className="h-11 w-full rounded-full border border-white/15 bg-night-800 pl-5 pr-12 text-base text-cream placeholder:text-cream/60 focus:border-silk-300"
          />
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-full text-silk-300"
          >
            <Search size={20} aria-hidden />
          </button>
        </form>
        <div className="ml-auto flex items-center">
          <LangToggle />
          <SectionMenu cats={menu} />
          <DesktopNav />
        </div>
      </div>
    </header>
  );
}
