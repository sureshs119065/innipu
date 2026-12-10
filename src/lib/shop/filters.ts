import type { Product } from "@/types/shop";

export const PRICE_BANDS = [
  { id: "u200", label: "Under ₹200", min: 0, max: 20000 },
  { id: "200-400", label: "₹200 to ₹400", min: 20000, max: 40000 },
  { id: "400-800", label: "₹400 to ₹800", min: 40000, max: 80000 },
  { id: "800p", label: "₹800 and up", min: 80000, max: Number.POSITIVE_INFINITY },
] as const;

export const SORTS = [
  { id: "popular", label: "Featured" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "newest", label: "Newest" },
  { id: "name", label: "Name A to Z" },
] as const;

export type SortId = (typeof SORTS)[number]["id"];
export type PriceId = (typeof PRICE_BANDS)[number]["id"];

export type ShopFilters = {
  q: string;
  type: "pack" | "tin" | null;
  towns: string[];
  price: PriceId | null;
  dietary: string[];
  sort: SortId;
};

export const EMPTY_FILTERS: ShopFilters = { q: "", type: null, towns: [], price: null, dietary: [], sort: "popular" };

export function minPrice(p: Product): number {
  return Math.min(...p.variants.map((v) => v.pricePaise));
}

export function activeFilterCount(f: ShopFilters): number {
  return (f.type ? 1 : 0) + f.towns.length + (f.price ? 1 : 0) + f.dietary.length;
}

export function buildQuery(f: ShopFilters): string {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  if (f.type) sp.set("type", f.type);
  if (f.towns.length) sp.set("town", f.towns.join(","));
  if (f.price) sp.set("price", f.price);
  if (f.dietary.length) sp.set("dietary", f.dietary.join(","));
  if (f.sort !== "popular") sp.set("sort", f.sort);
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export function applyFilters(products: Product[], f: ShopFilters): Product[] {
  const q = f.q.toLowerCase();
  const band = PRICE_BANDS.find((b) => b.id === f.price);
  const out = products.filter((p) => {
    if (q) {
      const hay = `${p.name} ${p.town ?? ""} ${p.flavor ?? ""} ${p.description ?? ""}`.toLowerCase();
      if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    if (f.type && p.type !== f.type) return false;
    if (f.towns.length && !(p.town && f.towns.includes(p.town))) return false;
    if (f.dietary.length && !f.dietary.every((d) => p.dietary.includes(d))) return false;
    if (band) {
      const m = minPrice(p);
      if (m < band.min || m >= band.max) return false;
    }
    return true;
  });
  switch (f.sort) {
    case "price-asc":
      return out.sort((a, b) => minPrice(a) - minPrice(b));
    case "price-desc":
      return out.sort((a, b) => minPrice(b) - minPrice(a));
    case "newest":
      return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    case "name":
      return out.sort((a, b) => a.name.localeCompare(b.name));
    default:
      return out;
  }
}
