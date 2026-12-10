import { T } from "@/components/i18n/T";
import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { X } from "lucide-react";
import { CategoryBrowser } from "@/components/shop/CategoryBrowser";
import { FilterBar } from "@/components/shop/FilterBar";
import { FestivalStrip } from "@/components/shop/FestivalStrip";
import { ProductCard } from "@/components/shop/ProductCard";
import { getCatalog } from "@/lib/shop/queries";
import { PRICE_BANDS, activeFilterCount, applyFilters, buildQuery, type ShopFilters } from "@/lib/shop/filters";
import { parseShopParams } from "@/lib/validators/shop";
import { isSupabaseConfigured } from "@/lib/supabase/public";

type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const f = parseShopParams(await searchParams);
  const filtered = Boolean(f.q) || activeFilterCount(f) > 0 || f.sort !== "popular";
  return {
    ...pageMeta(
      f.q ? `Search: ${f.q}` : "Shop South Indian sweets",
      "Mysore Pak, Palkova, Halwa and Laddu from the towns that invented them. Real ghee, packed fresh.",
      "/shop",
    ),
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

function chips(f: ShopFilters): { label: string; next: ShopFilters }[] {
  const out: { label: string; next: ShopFilters }[] = [];
  if (f.type) out.push({ label: f.type === "pack" ? "Packs" : "Gift tins", next: { ...f, type: null } });
  for (const t of f.towns) out.push({ label: t, next: { ...f, towns: f.towns.filter((x) => x !== t) } });
  if (f.price) out.push({ label: PRICE_BANDS.find((b) => b.id === f.price)?.label ?? f.price, next: { ...f, price: null } });
  for (const d of f.dietary) out.push({ label: d, next: { ...f, dietary: f.dietary.filter((x) => x !== d) } });
  return out;
}

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const filters = parseShopParams(await searchParams);
  const all = await getCatalog();
  const towns = [...new Set(all.map((p) => p.town).filter((t): t is string => Boolean(t)))].sort();
  const dietary = [...new Set(all.flatMap((p) => p.dietary))].sort();
  const items = applyFilters(all, filters);
  const active = chips(filters);
  const pristine = !filters.q && active.length === 0;

  return (
    <div className="mx-auto max-w-screen-xl px-4 pb-10 pt-6">
      <h1 className="mb-4 font-display text-4xl font-extrabold">{filters.q ? `Results for “${filters.q}”` : <T en="Shop" ta="கடை" />}</h1>
      <FilterBar key={buildQuery(filters)} filters={filters} towns={towns} dietary={dietary} />

      {active.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Active filters">
          {active.map((c) => (
            <li key={c.label}>
              <Link
                href={`/shop${buildQuery(c.next)}`}
                aria-label={`Remove filter ${c.label}`}
                className="flex min-h-touch items-center gap-1.5 rounded-full bg-ink/10 px-4 text-base capitalize"
              >
                {c.label} <X size={16} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pristine && <FestivalStrip />}
      {pristine && <CategoryBrowser products={all} />}

      <p className="mb-3 mt-6 text-base text-ink/80" role="status">
        {items.length} {items.length === 1 ? "sweet" : "sweets"}
      </p>

      {items.length === 0 ? (
        <div className="rounded-card bg-white shadow-sm ring-1 ring-ink/10 p-6 text-center">
          <p className="font-display text-xl font-bold">
            {all.length === 0 && !isSupabaseConfigured() ? "Catalog unavailable" : "Nothing matches"}
          </p>
          <p className="mt-1 text-base text-ink/80">
            {all.length === 0 && !isSupabaseConfigured()
              ? "Add the Supabase keys to .env.local, then run the migrations and seed."
              : "Try removing a filter or searching for something else."}
          </p>
          {active.length + (filters.q ? 1 : 0) > 0 && (
            <Link href="/shop" className="pill-btn mt-4 bg-flavor-mysore text-ink">
              Clear all
            </Link>
          )}
        </div>
      ) : (
        <ul data-testid="product-grid" className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 xl:gap-4">
          {items.map((p, i) => (
            <li key={p.id} className="min-w-0">
              <ProductCard product={p} priority={i < 2} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
