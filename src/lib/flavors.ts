export type Flavor = {
  slug: "mysore-pak" | "palkova" | "halwa" | "laddu" | "petti";
  name: string;
  tagline: string;
  bg: string;
  accent: string;
};

export const FLAVORS: Flavor[] = [
  { slug: "mysore-pak", name: "Mysore Pak", tagline: "Gram flour and ghee that melts before it chews.", bg: "#F7C948", accent: "#C98F00" },
  { slug: "palkova", name: "Palkova", tagline: "Milk simmered slow until it turns soft and sandy.", bg: "#FFF0CC", accent: "#E0B35C" },
  { slug: "halwa", name: "Halwa", tagline: "Wheat halwa, glossy red, stirred for hours.", bg: "#F4796B", accent: "#B93A2C" },
  { slug: "laddu", name: "Laddu", tagline: "Boondi, cardamom and cashews rolled warm.", bg: "#FF9F4A", accent: "#C45F0A" },
  { slug: "petti", name: "Petti", tagline: "The festive tin with one of everything.", bg: "#5FD6A8", accent: "#0F8A62" },
];
