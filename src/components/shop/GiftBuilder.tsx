"use client";

import { useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { useCart } from "@/stores/cart";
import { formatINR } from "@/lib/format";
import { BOX_FEE_PAISE, BOX_SIZES } from "@/lib/shop/constants";
import { FLAVORS } from "@/lib/flavors";
import type { FlavorSlug } from "@/types/shop";

export type BoxOption = {
  variantId: string;
  name: string;
  flavor: FlavorSlug | null;
  town: string | null;
  pricePaise: number;
  availableQty: number;
};

export function GiftBuilder({ options }: { options: BoxOption[] }) {
  const addBox = useCart((s) => s.addBox);
  const [sizeIdx, setSizeIdx] = useState(1);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const size = BOX_SIZES[sizeIdx];

  const total = useMemo(() => Object.values(counts).reduce((a, b) => a + b, 0), [counts]);
  const sweets = useMemo(
    () => options.reduce((sum, o) => sum + o.pricePaise * (counts[o.variantId] ?? 0), 0),
    [options, counts],
  );
  const full = total === size.packs;

  function pickSize(i: number) {
    const cap = BOX_SIZES[i].packs;
    let over = total - cap;
    const next = { ...counts };
    for (const o of [...options].reverse()) {
      while (over > 0 && (next[o.variantId] ?? 0) > 0) {
        next[o.variantId] -= 1;
        over -= 1;
      }
    }
    setCounts(next);
    setSizeIdx(i);
  }

  function change(id: string, delta: number, max: number) {
    setCounts((c) => {
      const cur = c[id] ?? 0;
      const n = Math.max(0, Math.min(max, cur + delta));
      return { ...c, [id]: n };
    });
  }

  function add() {
    const lines = options
      .filter((o) => (counts[o.variantId] ?? 0) > 0)
      .map((o) => ({ variantId: o.variantId, name: o.name, qty: counts[o.variantId] }));
    addBox({
      grams: size.grams,
      label: `${size.label} box · ${size.packs} packs of 250 g`,
      unitPaise: sweets + BOX_FEE_PAISE,
      lines,
    });
    setCounts({});
  }

  return (
    <div className="pb-4">
      <fieldset>
        <legend className="mb-2 font-display text-xl font-bold">Pick a box size</legend>
        <div className="flex flex-wrap gap-2">
          {BOX_SIZES.map((b, i) => (
            <div key={b.grams}>
              <input
                type="radio"
                name="box-size"
                id={`box-${b.grams}`}
                checked={i === sizeIdx}
                onChange={() => pickSize(i)}
                className="peer sr-only"
              />
              <label
                htmlFor={`box-${b.grams}`}
                className="flex min-h-touch cursor-pointer items-center rounded-full border border-ink/30 px-5 text-base font-semibold peer-checked:border-silk-700 peer-checked:bg-silk-400 peer-checked:text-ink peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-silk-700"
              >
                {b.label} · {b.packs} packs
              </label>
            </div>
          ))}
        </div>
      </fieldset>

      <h2 className="mb-3 mt-8 font-display text-xl font-bold">Fill your box with 250 g packs</h2>
      <ul className="space-y-3">
        {options.map((o) => {
          const n = counts[o.variantId] ?? 0;
          const max = Math.min(o.availableQty, n + (size.packs - total));
          const flavor = FLAVORS.find((f) => f.slug === o.flavor);
          return (
            <li key={o.variantId} className="flex items-center gap-3 rounded-card bg-white p-3 text-ink shadow-sm ring-1 ring-ink/10">
              <span
                aria-hidden
                className="h-12 w-12 shrink-0 rounded-2xl"
                style={{ background: flavor?.bg ?? "#FFF0CC" }}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-lg font-bold leading-tight">{o.name}</p>
                <p className="text-sm text-ink/70">
                  {formatINR(o.pricePaise)}
                  {o.town ? ` · ${o.town}` : ""}
                </p>
              </div>
              <div role="group" aria-label={`${o.name} quantity`} className="flex items-center rounded-full bg-ink/10 p-1">
                <button
                  type="button"
                  aria-label={`Remove one ${o.name}`}
                  disabled={n === 0}
                  onClick={() => change(o.variantId, -1, max)}
                  className="flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-40"
                >
                  <Minus size={18} aria-hidden />
                </button>
                <span className="w-7 text-center font-semibold" aria-live="polite">
                  {n}
                </span>
                <button
                  type="button"
                  aria-label={`Add one ${o.name}`}
                  disabled={n >= max}
                  onClick={() => change(o.variantId, 1, max)}
                  className="flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-40"
                >
                  <Plus size={18} aria-hidden />
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="sticky bottom-[calc(72px+env(safe-area-inset-bottom,0px))] z-30 -mx-4 mt-6 border-t border-ink/10 bg-cream/95 px-4 py-3 backdrop-blur-md lg:bottom-0">
        <div className="mx-auto max-w-screen-sm">
          <div
            role="progressbar"
            aria-label="Box filled"
            aria-valuemin={0}
            aria-valuemax={size.packs}
            aria-valuenow={total}
            className="h-2 overflow-hidden rounded-full bg-ink/10"
          >
            <div className="h-full rounded-full bg-silk-400" style={{ width: `${(total / size.packs) * 100}%` }} />
          </div>
          <div className="mt-3 flex items-center gap-3">
            <div className="min-w-0">
              <p className="text-sm text-ink/70" role="status">
                {full ? "Box is full" : `${total} of ${size.packs} packs. Add ${size.packs - total} more`}
              </p>
              <p className="font-display text-xl font-extrabold">{formatINR(sweets + (total > 0 ? BOX_FEE_PAISE : 0))}</p>
            </div>
            <button
              type="button"
              onClick={add}
              disabled={!full}
              className="pill-btn ml-auto min-w-0 flex-1 bg-silk-400 px-4 text-ink disabled:opacity-50"
            >
              Add box to cart
            </button>
          </div>
          <p className="mt-1 text-xs text-ink/70">Includes a {formatINR(BOX_FEE_PAISE)} box fee. GST included.</p>
        </div>
      </div>
    </div>
  );
}
