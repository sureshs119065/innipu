import { z } from "zod";
import { PRICE_BANDS, SORTS, type ShopFilters } from "@/lib/shop/filters";

const csv = z
  .string()
  .optional()
  .catch(undefined)
  .transform((s) =>
    s
      ? s
          .split(",")
          .map((x) => x.trim().slice(0, 40))
          .filter(Boolean)
          .slice(0, 10)
      : [],
  );

const schema = z.object({
  q: z.string().trim().max(60).optional().catch(undefined),
  type: z.enum(["pack", "tin"]).optional().catch(undefined),
  town: csv,
  dietary: csv,
  price: z.enum(PRICE_BANDS.map((b) => b.id) as [string, ...string[]]).optional().catch(undefined),
  sort: z.enum(SORTS.map((s) => s.id) as [string, ...string[]]).catch("popular"),
});

export function parseShopParams(raw: Record<string, string | string[] | undefined>): ShopFilters {
  const flat: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(raw)) flat[k] = Array.isArray(v) ? v[0] : v;
  const r = schema.parse(flat);
  return {
    q: r.q ?? "",
    type: r.type ?? null,
    towns: r.town,
    price: (r.price as ShopFilters["price"]) ?? null,
    dietary: r.dietary,
    sort: r.sort as ShopFilters["sort"],
  };
}

export const pincodeSchema = z.object({
  pin: z.string().regex(/^[1-9][0-9]{5}$/),
  slug: z.string().min(1).max(80),
});
