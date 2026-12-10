import { BOX_FEE_PAISE, BOX_PACK_G } from "@/lib/shop/constants";
import type { Product } from "@/types/shop";

// Ready-made gift combos. Built from whatever 250 g packs exist in the catalog (mock or live),
// so a combo silently drops any sweet that is missing or out of stock.
export type Combo = {
  slug: string;
  name: string;
  tagline: string;
  occasion: string;
  color: string;
  packs: number;
  grams: number;
  items: { variantId: string; productSlug: string; name: string; qty: number; image: string | null; unitPaise: number }[];
  pricePaise: number; // what the customer pays (sweets less combo discount, plus box fee)
  mrpPaise: number; // sweets at full price plus box fee
  discountPct: number;
};

type Def = { slug: string; name: string; tagline: string; occasion: string; color: string; discount: number; items: [string, number][] };

const DEFS: Def[] = [
  { slug: "diwali-dhamaka", name: "Diwali Dhamaka Box", tagline: "Mysore pak, laddu, palkova and halwa. One of each town.", occasion: "Diwali", color: "#FF9F4A", discount: 8, items: [["cashew-mysore-pak", 1], ["motichoor-laddu", 1], ["kesar-palkova", 1], ["tirunelveli-halwa", 1]] },
  { slug: "pongal-harvest", name: "Pongal Harvest Box", tagline: "Warm halwa and soft laddu for the harvest table.", occasion: "Pongal", color: "#F7C948", discount: 7, items: [["tirunelveli-halwa", 1], ["kasi-halwa", 1], ["classic-palkova", 1], ["rava-laddu", 1]] },
  { slug: "mysore-pak-duo", name: "Mysore Pak Duo", tagline: "Crisp classic and cashew-studded, side by side.", occasion: "Everyday", color: "#FFF0CC", discount: 5, items: [["classic-mysore-pak", 1], ["cashew-mysore-pak", 1]] },
  { slug: "milk-sweet-lovers", name: "Milk Sweet Lovers", tagline: "Four palkovas: classic, kesar, badam and date.", occasion: "Karthigai Deepam", color: "#F4796B", discount: 8, items: [["classic-palkova", 1], ["kesar-palkova", 1], ["badam-palkova", 1], ["date-palkova", 1]] },
  { slug: "return-gift-mini", name: "Return Gift Mini Set", tagline: "Two crowd-pleasers, packed to hand out.", occasion: "Return gifts", color: "#5FD6A8", discount: 5, items: [["besan-laddu", 1], ["rava-laddu", 1]] },
  { slug: "family-feast", name: "Family Feast Box", tagline: "Six packs, 1.5 kg, every flavour on the table.", occasion: "Family gatherings", color: "#FF9F4A", discount: 10, items: [["cashew-mysore-pak", 1], ["classic-palkova", 1], ["tirunelveli-halwa", 1], ["motichoor-laddu", 1], ["badam-halwa", 1], ["dry-fruit-laddu", 1]] },
];

export function buildCombos(products: Product[]): Combo[] {
  const out: Combo[] = [];
  for (const d of DEFS) {
    const items: Combo["items"] = [];
    for (const [slug, qty] of d.items) {
      const p = products.find((x) => x.slug === slug);
      const v = p?.variants.find((x) => x.weightG === BOX_PACK_G && x.availableQty >= qty);
      if (p && v) items.push({ variantId: v.id, productSlug: p.slug, name: p.name, qty, image: p.imageUrl, unitPaise: v.pricePaise });
    }
    if (items.length !== d.items.length) continue;
    const packs = items.reduce((n, i) => n + i.qty, 0);
    const sweets = items.reduce((n, i) => n + i.unitPaise * i.qty, 0);
    out.push({
      slug: d.slug,
      name: d.name,
      tagline: d.tagline,
      occasion: d.occasion,
      color: d.color,
      packs,
      grams: packs * BOX_PACK_G,
      items,
      pricePaise: Math.round((sweets * (100 - d.discount)) / 10000) * 100 + BOX_FEE_PAISE,
      mrpPaise: sweets + BOX_FEE_PAISE,
      discountPct: d.discount,
    });
  }
  return out;
}
