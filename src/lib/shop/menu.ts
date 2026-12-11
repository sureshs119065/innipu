import { FESTIVALS } from "@/lib/festivals";
import { FLAVORS } from "@/lib/flavors";
import { getCatalog } from "@/lib/shop/queries";
import { waLink } from "@/lib/whatsapp";
import type { Product } from "@/types/shop";

export type MenuCard = { title: string; href: string; image: string; bg: string; external?: boolean };
export type MenuCat = { id: "shop" | "combos" | "festivals" | "corporate" | "about" | "support"; label: string; cards: MenuCard[] };

const LOGO = "/logo.png";
const MAX_SHOP_CARDS = 12;

/**
 * Builds the mobile menu from the live catalog (whatever is visible in the shop and managed in admin),
 * so the menu never shows sweets that are not really for sale.
 * Demo/sample rows are left out as soon as at least one real product exists.
 */
export async function getMenuData(): Promise<MenuCat[]> {
  const all = await getCatalog();
  const real = all.filter((p) => !p.isDemo);
  const products: Product[] = real.length ? real : all;
  const withImage = products.filter((p) => p.imageUrl);
  const pool = (i: number) => (withImage.length ? withImage[i % withImage.length].imageUrl! : LOGO);
  const imageFor = (list: Product[], fallbackIndex: number) => list.find((p) => p.imageUrl)?.imageUrl ?? pool(fallbackIndex);
  const wa = waLink("Hi Mother Select, I want to ask about corporate gifting.");

  // Shop all: one card per sweet family, plus one per product that has no family.
  const shop: MenuCard[] = [{ title: "All Sweets", href: "/shop", image: pool(0), bg: "#FFF0CC" }];
  FLAVORS.forEach((f, i) => {
    const items = products.filter((p) => p.flavor === f.slug);
    if (!items.length) return;
    shop.push({
      title: f.name,
      href: f.slug === "petti" ? "/shop?type=tin" : `/shop?q=${encodeURIComponent(f.name)}`,
      image: imageFor(items, i),
      bg: f.bg,
    });
  });
  const palette = ["#FFF0CC", "#F7C948", "#FF9F4A", "#5FD6A8", "#F4796B", "#FBE3E4"];
  products
    .filter((p) => !p.flavor)
    .forEach((p, i) => shop.push({ title: p.name, href: `/shop/${p.slug}`, image: p.imageUrl ?? LOGO, bg: palette[i % palette.length] }));

  const tins = products.filter((p) => p.type === "tin");
  const combos: MenuCard[] = [
    { title: "Combos", href: "/gift-box", image: imageFor(tins, 1), bg: "#FF9F4A" },
    { title: "Build Your Gift Box", href: "/gift-box", image: pool(2), bg: "#5FD6A8" },
    ...(tins.length ? [{ title: "Gift Tins", href: "/shop?type=tin", image: imageFor(tins, 3), bg: "#F7C948" }] : []),
  ];

  const festivals: MenuCard[] = FESTIVALS.map((f, i) => ({
    title: f.name,
    href: `/collections/${f.slug}`,
    image: imageFor(products.filter((p) => p.flavor && f.flavors.includes(p.flavor)), i),
    bg: f.color,
  }));

  const corporate: MenuCard[] = [
    wa
      ? { title: "Corporate Gifting", href: wa, image: imageFor(tins, 4), bg: "#F4796B", external: true }
      : { title: "Corporate Gifting", href: "/gift-box", image: imageFor(tins, 4), bg: "#F4796B" },
  ];

  const about: MenuCard[] = [
    { title: "Our Story", href: "/#about", image: LOGO, bg: "#FFF0CC" },
    { title: "Our Flavors", href: "/#flavors", image: pool(5), bg: "#FF9F4A" },
    { title: "FAQ", href: "/#faq", image: pool(6), bg: "#FBE3E4" },
  ];

  const support: MenuCard[] = [
    { title: "Shipping", href: "/policies/shipping", image: pool(7), bg: "#5FD6A8" },
    { title: "Refunds", href: "/policies/refunds", image: pool(8), bg: "#F4796B" },
    { title: "Privacy", href: "/policies/privacy", image: pool(9), bg: "#FFF0CC" },
    { title: "Terms", href: "/policies/terms", image: pool(10), bg: "#F7C948" },
    ...(wa ? [{ title: "Chat on WhatsApp", href: wa, image: pool(11), bg: "#5FD6A8", external: true }] : []),
  ];

  return [
    { id: "shop", label: "Shop All", cards: shop.slice(0, MAX_SHOP_CARDS) },
    { id: "combos", label: "Combos", cards: combos },
    { id: "festivals", label: "Festivals", cards: festivals },
    { id: "corporate", label: "Corporate Gifting", cards: corporate },
    { id: "about", label: "About Us", cards: about },
    { id: "support", label: "Support", cards: support },
  ];
}
