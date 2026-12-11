"use client";

import { Plus } from "lucide-react";
import { useCart } from "@/stores/cart";
import type { Product } from "@/types/shop";

export function QuickAdd({ product }: { product: Product }) {
  const addItem = useCart((s) => s.addItem);
  const v = product.variants.find((x) => x.availableQty > 0);
  if (!v) {
    return (
      <p className="flex min-h-touch items-center justify-center rounded-full bg-ink/10 px-4 text-sm font-semibold text-ink/70">
        Sold out
      </p>
    );
  }
  return (
    <button
      type="button"
      onClick={() =>
        addItem({
          variantId: v.id,
          productSlug: product.slug,
          name: product.name,
          label: v.label,
          flavor: product.flavor,
          unitPaise: v.pricePaise,
        })
      }
      aria-label={`Add ${product.name}, ${v.label}, to cart`}
      className="flex min-h-touch w-full items-center justify-center gap-1.5 rounded-full border-2 border-ink bg-salmon px-4 font-display text-lg font-extrabold text-ink active:scale-95"
    >
      <Plus size={18} aria-hidden /> Add {v.label}
    </button>
  );
}
