import { MOCK_CATALOG } from "@/lib/shop/mock-catalog";
import type { FlavorSlug } from "@/types/shop";

export type MockReview = { id: string; rating: number; title: string; body: string; created_at: string; user_id: string; name: string };

const POOL: Record<FlavorSlug, [number, string, string, string][]> = {
  "mysore-pak": [
    [5, "Melts like it should", "Real ghee smell the moment I opened the box. Soft inside, crisp edges. Gone in two days.", "Karthik"],
    [5, "Tastes like Mysuru", "Reminds me of the sweet shop near the palace. Not too sweet.", "Divya"],
    [4, "Rich and generous", "Very rich, so a small piece is enough. Packing was neat.", "Suresh"],
  ],
  palkova: [
    [5, "Sandy and milky", "Exactly the grainy, caramel-y texture of a proper palkova. Finish it within a few days.", "Meena"],
    [4, "Lovely, not heavy", "Sweet but not cloying. Would love a bigger pack size.", "Arun"],
    [5, "Amma approved", "My mother said this is the closest to what she used to make.", "Lakshmi"],
  ],
  halwa: [
    [5, "Glossy and chewy", "Wheat halwa with a good ghee shine. The cashews are a bonus.", "Prakash"],
    [5, "Proper Nellai style", "Chewy, dark and not oily. Perfect for the festival table.", "Janani"],
    [4, "Great taste", "Slightly sweeter than I like, but the texture is spot on.", "Vignesh"],
  ],
  laddu: [
    [5, "Fresh boondi pearls", "Soft laddus that hold together and still fall apart in the mouth.", "Revathi"],
    [4, "Festive favourite", "Ordered for Diwali and the whole family finished them. Cardamom is lovely.", "Naveen"],
    [5, "Worth it", "Neatly packed, arrived fresh, and tastes homemade.", "Bhavani"],
  ],
  petti: [
    [5, "Perfect gift", "The tin looks beautiful and every sweet inside was fresh. Gave it as a return gift.", "Anitha"],
    [5, "Everyone wanted more", "Brought it to a family function. Gone before the main course.", "Ramesh"],
    [4, "Lovely tin", "Great variety. The tin is reusable, which is a nice touch.", "Sowmya"],
  ],
};

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export function mockReviewsFor(productId: string): MockReview[] {
  const p = MOCK_CATALOG.find((x) => x.id === productId);
  if (!p?.flavor) return [];
  const pool = POOL[p.flavor];
  const start = hash(productId) % pool.length;
  const n = 2 + (hash(productId) % 2); // 2 or 3 reviews per product
  return Array.from({ length: n }, (_, i) => {
    const [rating, title, body, name] = pool[(start + i) % pool.length];
    return { id: `${productId}-r${i}`, rating, title, body, name, user_id: `mock-user-${i}`, created_at: new Date(Date.UTC(2026, 10, 20 - i * 6)).toISOString() };
  });
}
