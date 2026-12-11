// Local photos by product slug. An image_url set in admin takes priority.
const SLUGS = [
  "peanut-chikki",
  "orange-candy",
  "pan-candy",
  "mint-candy",
  "sweet-coconut-ball",
  "roasted-gram-chikki",
  "sesame-chikki",
  "black-till-ball",
  "kamarcut",
  "sweet-house-bar",
  "kasi-halwa",
  "cashew-mysore-pak",
  "kesar-palkova",
  "tirunelveli-halwa",
  "badam-halwa",
  "motichoor-laddu",
  "rava-laddu",
  "dry-fruit-laddu",
  "mini-petti",
  "classic-petti",
  "festive-petti",
  "dry-fruit-mysore-pak",
  "mysore-pak-gift-tin",
  "classic-palkova",
  "badam-palkova",
  "date-palkova",
  "cashew-wheat-halwa",
];

export const productImage = (slug: string): string | null =>
  SLUGS.includes(slug) ? `/images/products/${slug}.webp` : null;
