import type { Flavor } from "@/lib/flavors";

export type FlavorSlug = Flavor["slug"];

export type Variant = {
  id: string;
  sku: string;
  label: string;
  weightG: number;
  pricePaise: number;
  mrpPaise: number;
  availableQty: number;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  flavor: FlavorSlug | null;
  type: "pack" | "tin";
  town: string | null;
  originShop: string | null;
  ingredients: string[];
  allergens: string[];
  dietary: string[];
  shelfLifeDays: number;
  imageUrl: string | null;
  isDemo: boolean;
  createdAt: string;
  variants: Variant[];
};
