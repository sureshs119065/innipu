import type { FlavorSlug } from "@/types/shop";

export type Festival = {
  slug: string;
  name: string;
  tagline: string;
  color: string;
  flavors: FlavorSlug[];
  /** Festival day as YYYY-MM-DD (IST). Leave out for collections with no fixed date. */
  date?: string;
};

/** Days before the festival that we stop promising delivery in time. Transit is 2 to 6 days, so keep a buffer. */
export const ORDER_LEAD_DAYS = 7;

const IST = "+05:30";

/** Last moment to order for the festival: end of day, ORDER_LEAD_DAYS before it. */
export function orderByTime(f: Festival): number | null {
  if (!f.date) return null;
  const day = new Date(`${f.date}T23:59:59${IST}`).getTime();
  return day - ORDER_LEAD_DAYS * 86_400_000;
}

export function festivalTime(f: Festival): number | null {
  return f.date ? new Date(`${f.date}T23:59:59${IST}`).getTime() : null;
}

export function formatDay(ms: number): string {
  return new Date(ms).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
}

export const FESTIVALS: Festival[] = [
  { slug: "diwali", name: "Diwali", tagline: "Light the lamps, load the plates.", color: "#FF9F4A", flavors: ["mysore-pak", "laddu", "petti"], date: "2027-10-28" },
  { slug: "pongal", name: "Pongal", tagline: "Harvest-day sweets, ghee first.", color: "#F7C948", flavors: ["halwa", "palkova", "laddu"], date: "2027-01-14" },
  { slug: "karthigai-deepam", name: "Karthigai Deepam", tagline: "Warm, sticky and glowing.", color: "#F4796B", flavors: ["halwa", "laddu"] },
  { slug: "tamil-new-year", name: "Tamil New Year", tagline: "Start the year sweet.", color: "#5FD6A8", flavors: ["mysore-pak", "palkova", "petti"], date: "2027-04-14" },
  { slug: "return-gifts", name: "Return gifts", tagline: "Tins that say thank you properly.", color: "#FFF0CC", flavors: ["petti", "mysore-pak"] },
];
