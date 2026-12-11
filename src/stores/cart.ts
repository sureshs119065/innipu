import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { MAX_LINE_QTY } from "@/lib/shop/constants";
import { inr, trackEvent } from "@/lib/analytics";
import type { FlavorSlug } from "@/types/shop";

export type BoxLine = { variantId: string; name: string; qty: number };

export type CartLine = {
  key: string;
  kind: "item" | "box";
  variantId?: string;
  productSlug?: string;
  name: string;
  label: string;
  flavor: FlavorSlug | null;
  unitPaise: number;
  qty: number;
  box?: { grams: number; lines: BoxLine[] };
};

type NewItem = Pick<CartLine, "variantId" | "productSlug" | "name" | "label" | "flavor" | "unitPaise">;
type NewBox = { name?: string; grams: number; label: string; unitPaise: number; lines: BoxLine[] };

type CartState = {
  lines: CartLine[];
  open: boolean;
  setOpen: (open: boolean) => void;
  addItem: (item: NewItem, qty?: number) => void;
  addBox: (box: NewBox) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

const clamp = (n: number) => Math.max(1, Math.min(MAX_LINE_QTY, n));

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      open: false,
      setOpen: (open) => set({ open }),
      addItem: (item, qty = 1) => {
        trackEvent("add_to_cart", {
          value: inr(item.unitPaise * qty),
          items: [{ item_id: item.variantId, item_name: item.name, item_variant: item.label, price: inr(item.unitPaise), quantity: qty }],
        });
        set((s) => {
          const existing = s.lines.find((l) => l.kind === "item" && l.variantId === item.variantId);
          if (existing) {
            return { lines: s.lines.map((l) => (l === existing ? { ...l, qty: clamp(l.qty + qty) } : l)), open: true };
          }
          return { lines: [...s.lines, { ...item, key: `v-${item.variantId}`, kind: "item", qty: clamp(qty) }], open: true };
        });
      },
      addBox: (box) => {
        trackEvent("add_to_cart", { value: inr(box.unitPaise), items: [{ item_name: box.name ?? "Custom gift box", item_variant: box.label, price: inr(box.unitPaise), quantity: 1 }] });
        set((s) => ({
          lines: [
            ...s.lines,
            {
              key: `box-${Date.now()}`,
              kind: "box",
              name: box.name ?? "Custom gift box",
              label: box.label,
              flavor: "petti",
              unitPaise: box.unitPaise,
              qty: 1,
              box: { grams: box.grams, lines: box.lines },
            },
          ],
          open: true,
        }));
      },
      setQty: (key, qty) => set((s) => ({ lines: s.lines.map((l) => (l.key === key ? { ...l, qty: clamp(qty) } : l)) })),
      remove: (key) => set((s) => ({ lines: s.lines.filter((l) => l.key !== key) })),
      clear: () => set({ lines: [] }),
    }),
    {
      name: "mother-select-cart",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ lines: s.lines }),
      skipHydration: true,
    },
  ),
);

export const selectCount = (s: CartState) => s.lines.reduce((n, l) => n + l.qty, 0);
export const selectSubtotal = (s: CartState) => s.lines.reduce((n, l) => n + l.unitPaise * l.qty, 0);
