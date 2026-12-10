"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { useCart } from "@/stores/cart";
import type { FlavorSlug } from "@/types/shop";

export type ReorderItem = { variantId: string; productSlug: string; name: string; label: string; flavor: FlavorSlug | null; unitPaise: number; qty: number };

export function ReorderButton({ items, skipped }: { items: ReorderItem[]; skipped: number }) {
  const addItem = useCart((s) => s.addItem);
  const [done, setDone] = useState(false);
  if (items.length === 0) return <p className="text-base text-ink/70">These items are not available to reorder right now.</p>;
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          items.forEach(({ qty, ...item }) => addItem(item, qty));
          setDone(true);
        }}
        className="pill-btn bg-silk-400 text-ink"
      >
        <RotateCcw size={20} aria-hidden /> Reorder
      </button>
      <p role="status" className="mt-2 text-sm text-ink/80">
        {done ? "Added to cart at today’s prices." : "Adds available items at today’s prices."}
        {skipped > 0 ? ` ${skipped} item${skipped > 1 ? "s" : ""} (gift boxes or sold out) skipped.` : ""}
      </p>
    </div>
  );
}
