import type { FlavorSlug } from "@/types/shop";

export type Festival = {
  slug: string;
  name: string;
  tagline: string;
  color: string;
  flavors: FlavorSlug[];
};

export const FESTIVALS: Festival[] = [
  { slug: "diwali", name: "Diwali", tagline: "Light the lamps, load the plates.", color: "#FF9F4A", flavors: ["mysore-pak", "laddu", "petti"] },
  { slug: "pongal", name: "Pongal", tagline: "Harvest-day sweets, ghee first.", color: "#F7C948", flavors: ["halwa", "palkova", "laddu"] },
  { slug: "karthigai-deepam", name: "Karthigai Deepam", tagline: "Warm, sticky and glowing.", color: "#F4796B", flavors: ["halwa", "laddu"] },
  { slug: "tamil-new-year", name: "Tamil New Year", tagline: "Start the year sweet.", color: "#5FD6A8", flavors: ["mysore-pak", "palkova", "petti"] },
  { slug: "return-gifts", name: "Return gifts", tagline: "Tins that say thank you properly.", color: "#FFF0CC", flavors: ["petti", "mysore-pak"] },
];
