"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import {
  EMPTY_FILTERS,
  PRICE_BANDS,
  SORTS,
  activeFilterCount,
  buildQuery,
  type ShopFilters,
} from "@/lib/shop/filters";

type Props = { filters: ShopFilters; towns: string[]; dietary: string[] };

const chip = (on: boolean) =>
  `min-h-touch rounded-full border px-4 text-base font-medium ${
    on ? "border-ink bg-ink text-cream" : "border-ink/25 bg-transparent text-ink"
  }`;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function FilterBar({ filters, towns, dietary }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ShopFilters>(filters);
  const [q, setQ] = useState(filters.q);

  const go = (next: ShopFilters) => router.push(`/shop${buildQuery(next)}`);
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const count = activeFilterCount(filters);

  return (
    <div className="space-y-3">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          go({ ...filters, q: q.trim() });
        }}
        className="relative"
      >
        <label htmlFor="shop-search" className="sr-only">
          Search sweets
        </label>
        <input
          id="shop-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          enterKeyHint="search"
          autoComplete="off"
          maxLength={60}
          placeholder="Search by sweet, flavor or town"
          className="h-12 w-full rounded-full border border-ink/10 bg-white shadow-sm ring-1 ring-ink/10 pl-5 pr-12 text-base text-ink placeholder:text-ink/50 focus:border-silk-700"
        />
        <button
          type="submit"
          aria-label="Search"
          className="absolute right-0 top-0 flex h-12 w-12 items-center justify-center rounded-full text-silk-700"
        >
          <Search size={20} aria-hidden />
        </button>
      </form>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            setDraft(filters);
            setOpen(true);
          }}
          aria-haspopup="dialog"
          className="flex min-h-touch items-center gap-2 rounded-full bg-flavor-mysore px-5 font-display text-lg font-bold text-ink"
        >
          <SlidersHorizontal size={18} aria-hidden /> Filters{count > 0 ? ` (${count})` : ""}
        </button>
        <div className="ml-auto">
          <label htmlFor="shop-sort" className="sr-only">
            Sort by
          </label>
          <select
            id="shop-sort"
            value={filters.sort}
            onChange={(e) => go({ ...filters, sort: e.target.value as ShopFilters["sort"] })}
            className="h-11 rounded-full border border-ink/10 bg-white shadow-sm ring-1 ring-ink/10 px-4 text-base text-ink"
          >
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Filters"
        footer={
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setDraft({ ...EMPTY_FILTERS, q: filters.q, sort: filters.sort })}
              className="min-h-[52px] flex-1 rounded-full border border-ink/25 font-display text-lg font-bold"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                go(draft);
              }}
              className="min-h-[52px] flex-[2] rounded-full bg-silk-400 font-display text-lg font-extrabold text-ink"
            >
              Show results
            </button>
          </div>
        }
      >
        <fieldset className="mt-2">
          <legend className="mb-2 font-display text-lg font-bold">Type</legend>
          <div className="flex flex-wrap gap-2">
            {(["pack", "tin"] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={draft.type === t}
                onClick={() => setDraft({ ...draft, type: draft.type === t ? null : t })}
                className={chip(draft.type === t)}
              >
                {t === "pack" ? "Packs" : "Gift tins"}
              </button>
            ))}
          </div>
        </fieldset>

        {towns.length > 0 && (
          <fieldset className="mt-5">
            <legend className="mb-2 font-display text-lg font-bold">Town</legend>
            <div className="flex flex-wrap gap-2">
              {towns.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={draft.towns.includes(t)}
                  onClick={() => setDraft({ ...draft, towns: toggle(draft.towns, t) })}
                  className={chip(draft.towns.includes(t))}
                >
                  {t}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset className="mt-5">
          <legend className="mb-2 font-display text-lg font-bold">Price</legend>
          <div className="flex flex-wrap gap-2">
            {PRICE_BANDS.map((b) => (
              <button
                key={b.id}
                type="button"
                aria-pressed={draft.price === b.id}
                onClick={() => setDraft({ ...draft, price: draft.price === b.id ? null : b.id })}
                className={chip(draft.price === b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>
        </fieldset>

        {dietary.length > 0 && (
          <fieldset className="mb-2 mt-5">
            <legend className="mb-2 font-display text-lg font-bold">Dietary</legend>
            <div className="flex flex-wrap gap-2">
              {dietary.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={draft.dietary.includes(d)}
                  onClick={() => setDraft({ ...draft, dietary: toggle(draft.dietary, d) })}
                  className={chip(draft.dietary.includes(d))}
                >
                  {cap(d)}
                </button>
              ))}
            </div>
          </fieldset>
        )}
      </Sheet>
    </div>
  );
}
