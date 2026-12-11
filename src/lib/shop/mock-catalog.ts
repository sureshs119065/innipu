import { productImage } from "@/lib/product-images";
import type { FlavorSlug, Product, Variant } from "@/types/shop";

// Sample catalog used when Supabase is not configured (or NEXT_PUBLIC_USE_MOCK_DATA=true).
// Mirrors supabase/seed.sql: same 20 products, same prices, 250 g + 500 g packs, one size for tins.
// Mock variants carry ids that start with "mock-"; checkout needs the real database.
export const isMockData = () =>
  process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true" ||
  !(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

type Row = [slug: string, name: string, flavor: FlavorSlug, type: Product["type"], town: string, shop: string, basePaise: number, weightG: number, blurb: string];

const ROWS: Row[] = [
  ["classic-mysore-pak", "Classic Mysore Pak", "mysore-pak", "pack", "Mysuru", "Guru Sweets", 22000, 250, "Crisp edges, melting centre, loads of ghee."],
  ["soft-mysore-pak", "Soft Mysore Pak", "mysore-pak", "pack", "Mysuru", "Guru Sweets", 24000, 250, "The soft, fudgy style that melts on the tongue."],
  ["cashew-mysore-pak", "Cashew Mysore Pak", "mysore-pak", "pack", "Mysuru", "Guru Sweets", 29000, 250, "Classic Mysore Pak studded with roasted cashew."],
  ["dry-fruit-mysore-pak", "Dry Fruit Mysore Pak", "mysore-pak", "pack", "Mysuru", "Guru Sweets", 32000, 250, "Almond, cashew and pistachio in ghee-rich Mysore Pak."],
  ["classic-palkova", "Classic Palkova", "palkova", "pack", "Srivilliputhur", "Amma Milk Sweets", 21000, 250, "Slow-reduced milk, sandy and sweet."],
  ["badam-palkova", "Badam Palkova", "palkova", "pack", "Srivilliputhur", "Amma Milk Sweets", 28000, 250, "Palkova with ground almond."],
  ["date-palkova", "Date Palkova", "palkova", "pack", "Srivilliputhur", "Amma Milk Sweets", 26000, 250, "Less sugar, sweetened with dates."],
  ["kesar-palkova", "Kesar Palkova", "palkova", "pack", "Srivilliputhur", "Amma Milk Sweets", 30000, 250, "Saffron-scented palkova."],
  ["tirunelveli-halwa", "Tirunelveli Halwa", "halwa", "pack", "Tirunelveli", "Nellai Halwa House", 20000, 250, "Glossy wheat halwa in the Tirunelveli style."],
  ["cashew-wheat-halwa", "Cashew Wheat Halwa", "halwa", "pack", "Tirunelveli", "Nellai Halwa House", 23000, 250, "Wheat halwa with fried cashew."],
  ["kasi-halwa", "Kasi Halwa", "halwa", "pack", "Tirunelveli", "Nellai Halwa House", 19000, 250, "Ash gourd halwa, soft and translucent."],
  ["badam-halwa", "Badam Halwa", "halwa", "pack", "Tirunelveli", "Nellai Halwa House", 34000, 250, "Rich almond halwa finished with ghee."],
  ["motichoor-laddu", "Motichoor Laddu", "laddu", "pack", "Madurai", "Maami Kitchen", 21000, 250, "Tiny boondi pearls pressed into soft laddus."],
  ["besan-laddu", "Besan Laddu", "laddu", "pack", "Madurai", "Maami Kitchen", 20000, 250, "Roasted gram flour, ghee and cardamom."],
  ["rava-laddu", "Rava Laddu", "laddu", "pack", "Madurai", "Maami Kitchen", 18000, 250, "Semolina laddu with coconut and cashew."],
  ["dry-fruit-laddu", "Dry Fruit Laddu", "laddu", "pack", "Madurai", "Maami Kitchen", 32000, 250, "Dates, nuts and seeds, no refined sugar."],
  ["mini-petti", "Mini Petti", "petti", "tin", "Coimbatore", "Kovai Sweets", 44900, 250, "A pocket tin with four sweets."],
  ["classic-petti", "Classic Petti", "petti", "tin", "Coimbatore", "Kovai Sweets", 84900, 500, "Five sweets in the signature Mother Select tin."],
  ["festive-petti", "Festive Petti", "petti", "tin", "Coimbatore", "Kovai Sweets", 159900, 1000, "The big festival tin with six sweets."],
  ["mysore-pak-gift-tin", "Mysore Pak Gift Tin", "petti", "tin", "Mysuru", "Guru Sweets", 59900, 500, "Three kinds of Mysore Pak in one gift tin."],
];

const INGREDIENTS: Record<FlavorSlug, string[]> = {
  "mysore-pak": ["gram flour", "ghee", "sugar"],
  palkova: ["milk", "sugar", "ghee"],
  halwa: ["wheat", "sugar", "ghee", "cashew"],
  laddu: ["gram flour", "sugar", "ghee", "cashew", "cardamom"],
  petti: ["assorted sweets", "ghee", "sugar", "nuts"],
};
const ALLERGENS: Record<FlavorSlug, string[]> = {
  "mysore-pak": ["milk"],
  palkova: ["milk"],
  halwa: ["gluten", "milk", "tree nuts"],
  laddu: ["milk", "tree nuts"],
  petti: ["gluten", "milk", "tree nuts"],
};
const SHELF: Record<FlavorSlug, number> = { "mysore-pak": 20, palkova: 5, halwa: 15, laddu: 15, petti: 10 };

// Photos missing for a few products reuse a sibling's picture.
const IMAGE_FALLBACK: Record<string, string> = {
  "classic-mysore-pak": "cashew-mysore-pak",
  "soft-mysore-pak": "cashew-mysore-pak",
  "besan-laddu": "motichoor-laddu",
};

const mrp = (p: number) => (Math.floor((p * 1.1) / 100) + 1) * 100;
const fmtWeight = (g: number) => (g >= 1000 ? `${g / 1000} kg` : `${g} g`);

function variant(slug: string, w: number, price: number): Variant {
  return {
    id: `mock-${slug}-${w}`,
    sku: `DEMO-${slug.toUpperCase().replace(/-/g, "_")}-${w}`,
    label: fmtWeight(w),
    weightG: w,
    pricePaise: Math.floor(price / 100) * 100,
    mrpPaise: mrp(price),
    availableQty: 40,
  };
}

export const MOCK_CATALOG: Product[] = ROWS.map(([slug, name, flavor, type, town, shop, base, weight, blurb], k): Product => ({
  id: `mock-${slug}`,
  slug,
  name,
  description: `[DEMO] ${blurb}`,
  flavor,
  type,
  town,
  originShop: shop,
  ingredients: INGREDIENTS[flavor],
  allergens: ALLERGENS[flavor],
  dietary: ["vegetarian"],
  shelfLifeDays: SHELF[flavor],
  imageUrl: productImage(slug) ?? productImage(IMAGE_FALLBACK[slug] ?? "") ?? null,
  isDemo: true,
  createdAt: new Date(Date.UTC(2026, 9, 1, 0, 0, k)).toISOString(),
  variants: type === "pack" ? [variant(slug, 250, base), variant(slug, 500, base * 1.9)] : [variant(slug, weight, base)],
}));
