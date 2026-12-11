// The five products that star on the home page: hero stage, 3D ring, big colour carousel and mood arc.
// To feature a different product, change its slug here and put a transparent photo at
// public/images/products/<slug>.webp (square works best). Live name and price come from the database.
export type StageItem = {
  /** 96px picker thumbnail. */
  thumb: string;
  /** Small 640px copy used by the 3D scenes (made by `npm run stage-textures`). */
  texture: string;
  slug: string;
  name: string;
  split: [string, string]; // the big two-line word in the colour carousel
  tagline: string;
  mood: string;
  bg: string;
  accent: string;
  image: string;
  weight: string;
  pricePaise: number; // fallback only, used when the database is not reachable
};

const raw: Omit<StageItem, "image" | "texture" | "thumb">[] = [
  { slug: "peanut-chikki", name: "Peanut Chikki", split: ["PEANUT", "CHIKKI"], tagline: "Roasted peanuts set in jaggery, snapped into crunchy bars.", mood: "Snacky", bg: "#F7C948", accent: "#C98F00", weight: "200 g", pricePaise: 30000 },
  { slug: "orange-candy", name: "Orange Candy", split: ["ORANGE", "CANDY"], tagline: "Sugar-dusted orange slices, the classic school-gate sweet.", mood: "Happy", bg: "#FF9F4A", accent: "#C45F0A", weight: "300 g", pricePaise: 30000 },
  { slug: "pan-candy", name: "Pan Candy", split: ["PAN", "CANDY"], tagline: "The after-meal paan flavour, in a candy you can pocket.", mood: "Full", bg: "#F4796B", accent: "#B93A2C", weight: "300 g", pricePaise: 30000 },
  { slug: "mint-candy", name: "Mint Candy", split: ["MINT", "CANDY"], tagline: "Cool peppermint that wakes you right up.", mood: "Sleepy", bg: "#5FD6A8", accent: "#0F8A62", weight: "300 g", pricePaise: 30000 },
  { slug: "sweet-coconut-ball", name: "Sweet Coconut Ball", split: ["SWEET", "BALL"], tagline: "Soft jaggery balls with a whisper of cardamom.", mood: "Homesick", bg: "#FFF0CC", accent: "#E0B35C", weight: "200 g", pricePaise: 30000 },
];

export const STAGE: StageItem[] = raw.map((r) => ({ ...r, image: `/images/products/${r.slug}.webp`, texture: `/images/stage/${r.slug}.webp`, thumb: `/images/stage/thumb/${r.slug}.webp` }));
export const STAGE_SLUGS = STAGE.map((s) => s.slug);
export const stageIndex = (slug: string) => Math.max(0, STAGE.findIndex((s) => s.slug === slug));
export const stageItem = (slug: string) => STAGE[stageIndex(slug)];
