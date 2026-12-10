import { getCatalog, getReviewStats } from "@/lib/shop/queries";
import { productImage } from "@/lib/product-images";
import type { CardData } from "@/components/showcase/ShowcaseCard";
import type { Product } from "@/types/shop";

// Fallback rows mirror supabase/seed.sql so the showcase still renders without Supabase.
const FALLBACK: Record<string, [string, Product["flavor"], string, number, string]> = {
  "cashew-mysore-pak": ["Cashew Mysore Pak", "mysore-pak", "Mysuru", 29000, "250 g"],
  "classic-palkova": ["Classic Palkova", "palkova", "Srivilliputhur", 21000, "250 g"],
  "kesar-palkova": ["Kesar Palkova", "palkova", "Srivilliputhur", 30000, "250 g"],
  "tirunelveli-halwa": ["Tirunelveli Halwa", "halwa", "Tirunelveli", 20000, "250 g"],
  "badam-halwa": ["Badam Halwa", "halwa", "Tirunelveli", 34000, "250 g"],
  "motichoor-laddu": ["Motichoor Laddu", "laddu", "Madurai", 21000, "250 g"],
  "dry-fruit-laddu": ["Dry Fruit Laddu", "laddu", "Madurai", 32000, "250 g"],
  "mini-petti": ["Mini Petti", "petti", "Coimbatore", 44900, "250 g"],
  "classic-petti": ["Classic Petti", "petti", "Coimbatore", 84900, "500 g"],
  "festive-petti": ["Festive Petti", "petti", "Coimbatore", 159900, "1 kg"],
  "mysore-pak-gift-tin": ["Mysore Pak Gift Tin", "petti", "Mysuru", 59900, "500 g"],
};

const mrpOf = (p: number) => (Math.floor((p * 1.1) / 100) + 1) * 100;

export async function getShowcaseCards(slugs: string[]): Promise<CardData[]> {
  const catalog = await getCatalog();
  return Promise.all(
    slugs.map(async (slug): Promise<CardData> => {
      const live = catalog.find((p) => p.slug === slug);
      const fb = FALLBACK[slug];
      const v = live?.variants[0];
      const stats = live ? await getReviewStats(live.id).catch(() => ({ count: 0, avg: 0 })) : { count: 0, avg: 0 };
      return {
        slug,
        name: live?.name ?? fb?.[0] ?? slug,
        flavor: live?.flavor ?? fb?.[1] ?? null,
        town: live?.town ?? fb?.[2] ?? null,
        image: live?.imageUrl ?? productImage(slug) ?? "",
        pricePaise: v?.pricePaise ?? fb?.[3] ?? 0,
        mrpPaise: v?.mrpPaise ?? mrpOf(fb?.[3] ?? 0),
        weight: v?.label ?? fb?.[4] ?? "",
        product: live,
        rating: stats.count ? stats.avg : undefined,
      };
    }),
  );
}
