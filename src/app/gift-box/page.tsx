import { T } from "@/components/i18n/T";
import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import { ComboCards } from "@/components/shop/ComboCards";
import { buildCombos } from "@/lib/shop/combos";
import { GiftBuilder, type BoxOption } from "@/components/shop/GiftBuilder";
import { getCatalog } from "@/lib/shop/queries";
import { BOX_PACK_G } from "@/lib/shop/constants";
import { isSupabaseConfigured } from "@/lib/supabase/public";

export const metadata: Metadata = pageMeta(
  "Build a gift box",
  "Pick your own mix of Mysore Pak, Palkova, Halwa and Laddu and we pack it in a Mother Select gift box.",
  "/gift-box",
);

export default async function GiftBoxPage() {
  const products = await getCatalog();
  const options: BoxOption[] = products
    .filter((p) => p.type === "pack")
    .flatMap((p) => {
      const v = p.variants.find((x) => x.weightG === BOX_PACK_G);
      return v
        ? [{ variantId: v.id, name: p.name, flavor: p.flavor, town: p.town, pricePaise: v.pricePaise, availableQty: v.availableQty }]
        : [];
    });

  const combos = buildCombos(products);

  return (
    <div className="mx-auto max-w-screen-md px-4 pb-10 pt-6">
      <h1 className="font-display text-4xl font-extrabold"><T en="Build your gift box" ta="உங்கள் பரிசு பெட்டியை உருவாக்குங்கள்" /></h1>
      <p className="mb-6 mt-2 text-base text-ink/80">Pick a ready-made combo, or choose a size and fill every slot yourself. One pack is 250 g.</p>
      {combos.length > 0 && <ComboCards combos={combos} />}
      {combos.length > 0 && options.length > 0 && <h2 className="mb-3 font-display text-2xl font-extrabold">Or build your own</h2>}
      {options.length === 0 ? (
        <p className="rounded-card bg-white shadow-sm ring-1 ring-ink/10 p-5 text-base">
          {isSupabaseConfigured()
            ? "No sweets are available for boxes right now."
            : "Catalog unavailable. Add the Supabase keys to .env.local, then run the migrations and seed."}
        </p>
      ) : (
        <GiftBuilder options={options} />
      )}
    </div>
  );
}
