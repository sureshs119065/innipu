import { cache } from "react";
import { unstable_cache } from "next/cache";
import { getPublicClient } from "@/lib/supabase/public";
import { productImage } from "@/lib/product-images";
import { MOCK_CATALOG, isMockData } from "@/lib/shop/mock-catalog";
import { mockReviewsFor } from "@/lib/shop/mock-reviews";
import type { Product } from "@/types/shop";

type VariantRow = { id: string; sku: string; label: string; weight_g: number; price_paise: number; mrp_paise: number; is_active: boolean };
type ProductRow = {
  id: string; slug: string; name: string; description: string | null; flavor: Product["flavor"]; type: Product["type"];
  town: string | null; origin_shop: string | null; ingredients: string[]; allergens: string[]; dietary: string[];
  shelf_life_days: number; image_url: string | null; gallery: string[] | null; is_demo: boolean; created_at: string; variants: VariantRow[];
};

const loadCatalog = async (): Promise<Product[]> => {
  const sb = getPublicClient();
  if (!sb) return [];
  const { data, error } = await sb
    .from("products")
    .select(
      "id,slug,name,description,flavor,type,town,origin_shop,ingredients,allergens,dietary,shelf_life_days,image_url,gallery,is_demo,created_at,variants(id,sku,label,weight_g,price_paise,mrp_paise,is_active)",
    )
    .eq("is_active", true)
    .order("created_at", { ascending: true });
  if (error || !data) return [];
  const rows = data as unknown as ProductRow[];
  const ids = rows.flatMap((p) => p.variants.filter((v) => v.is_active).map((v) => v.id));
  const stock = new Map<string, number>();
  if (ids.length) {
    const res = await sb.from("variant_stock").select("variant_id,available_qty").in("variant_id", ids);
    for (const r of (res.data ?? []) as { variant_id: string; available_qty: number }[]) stock.set(r.variant_id, r.available_qty);
  }
  return rows
    .map((p): Product => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      description: p.description,
      flavor: p.flavor,
      type: p.type,
      town: p.town,
      originShop: p.origin_shop,
      ingredients: p.ingredients,
      allergens: p.allergens,
      dietary: p.dietary,
      shelfLifeDays: p.shelf_life_days,
      imageUrl: p.image_url ?? productImage(p.slug),
      gallery: p.gallery ?? [],
      isDemo: p.is_demo,
      createdAt: p.created_at,
      variants: p.variants
        .filter((v) => v.is_active)
        .sort((a, b) => a.weight_g - b.weight_g)
        .map((v) => ({
          id: v.id,
          sku: v.sku,
          label: v.label,
          weightG: v.weight_g,
          pricePaise: v.price_paise,
          mrpPaise: v.mrp_paise,
          availableQty: stock.get(v.id) ?? 0,
        })),
    }))
    .filter((p) => p.variants.length > 0);
};

const cachedCatalog = unstable_cache(loadCatalog, ["catalog-v1"], { tags: ["catalog"], revalidate: 300 });

export const getCatalog = cache(async (): Promise<Product[]> => (isMockData() ? MOCK_CATALOG : cachedCatalog()));

export async function getProductBySlug(slug: string): Promise<Product | null> {
  return (await getCatalog()).find((p) => p.slug === slug) ?? null;
}

export async function getShelfLife(slug: string): Promise<number | null> {
  return (await getProductBySlug(slug))?.shelfLifeDays ?? null;
}

export async function getReviewStats(productId: string): Promise<{ count: number; avg: number }> {
  if (isMockData()) {
    if (process.env.NODE_ENV === "production") return { count: 0, avg: 0 };
    const r = mockReviewsFor(productId);
    return r.length ? { count: r.length, avg: r.reduce((n, x) => n + x.rating, 0) / r.length } : { count: 0, avg: 0 };
  }
  const sb = getPublicClient();
  if (!sb) return { count: 0, avg: 0 };
  const { data } = await sb.from("reviews").select("rating").eq("product_id", productId).eq("is_approved", true);
  const ratings = (data ?? []) as { rating: number }[];
  if (!ratings.length) return { count: 0, avg: 0 };
  return { count: ratings.length, avg: ratings.reduce((s, r) => s + r.rating, 0) / ratings.length };
}
