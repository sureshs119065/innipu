import type { Flavor } from "@/lib/flavors";
import { productImage } from "@/lib/product-images";

// One hero product per flavor, used by the 3D stage, the flavor carousel and the mood arc.
// Prices mirror supabase/seed.sql (250 g packs / tins). Live catalog data overrides these when available.
export type ShowcaseItem = {
  flavor: Flavor["slug"];
  slug: string;
  name: string;
  town: string;
  weight: string;
  pricePaise: number;
  mrpPaise: number;
  image: string;
};

const raw: Omit<ShowcaseItem, "image">[] = [
  { flavor: "mysore-pak", slug: "cashew-mysore-pak", name: "Cashew Mysore Pak", town: "Mysuru", weight: "250 g", pricePaise: 29000, mrpPaise: 32000 },
  { flavor: "palkova", slug: "classic-palkova", name: "Classic Palkova", town: "Srivilliputhur", weight: "250 g", pricePaise: 21000, mrpPaise: 23200 },
  { flavor: "halwa", slug: "tirunelveli-halwa", name: "Tirunelveli Halwa", town: "Tirunelveli", weight: "250 g", pricePaise: 20000, mrpPaise: 22100 },
  { flavor: "laddu", slug: "motichoor-laddu", name: "Motichoor Laddu", town: "Madurai", weight: "250 g", pricePaise: 21000, mrpPaise: 23200 },
  { flavor: "petti", slug: "festive-petti", name: "Festive Petti", town: "Coimbatore", weight: "1 kg", pricePaise: 159900, mrpPaise: 175900 },
];

export const SHOWCASE: ShowcaseItem[] = raw.map((r) => ({ ...r, image: productImage(r.slug)! }));

export const showcaseFor = (flavor: Flavor["slug"]) => SHOWCASE.find((s) => s.flavor === flavor)!;

export const rupees = (paise: number) => `Rs. ${(paise / 100).toFixed(2)}`;
export const discountPct = (price: number, mrp: number) => (mrp > price ? Math.round((1 - price / mrp) * 100) : 0);
