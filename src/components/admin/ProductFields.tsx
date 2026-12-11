import { Check, Field } from "@/components/admin/ui";
import { ImageManager } from "@/components/admin/ImageManager";
import { FLAVORS } from "@/lib/flavors";

export type ProductRow = {
  id: string; name: string; slug: string; description: string | null; flavor: string | null; type: "pack" | "tin";
  town: string | null; origin_shop: string | null; ingredients: string[]; allergens: string[]; dietary: string[];
  shelf_life_days: number; image_url: string | null; gallery: string[] | null; is_active: boolean;
};

export function ProductFields({ p }: { p?: ProductRow }) {
  return (
    <>
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Name" name="name" required defaultValue={p?.name} />
        <Field label="Slug" name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={p?.slug} />
        <label className="block">
          <span className="label">Flavor</span>
          <select className="field" name="flavor" defaultValue={p?.flavor ?? ""}>
            <option value="">None</option>
            {FLAVORS.map((f) => <option key={f.slug} value={f.slug}>{f.name}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="label">Type</span>
          <select className="field" name="type" defaultValue={p?.type ?? "pack"}><option value="pack">Pack</option><option value="tin">Gift tin</option></select>
        </label>
        <Field label="Town" name="town" defaultValue={p?.town ?? ""} />
        <Field label="Origin shop" name="origin_shop" defaultValue={p?.origin_shop ?? ""} />
        <Field label="Shelf life (days)" name="shelf_life_days" type="number" min={1} max={365} required defaultValue={p?.shelf_life_days ?? 15} />
      </div>
      <ImageManager main={p?.image_url ?? null} gallery={p?.gallery ?? []} />
      <label className="block">
        <span className="label">Description</span>
        <textarea className="field min-h-[96px]" name="description" maxLength={2000} defaultValue={p?.description ?? ""} />
      </label>
      <Field label="Ingredients (comma separated)" name="ingredients" defaultValue={p?.ingredients.join(", ")} />
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Allergens (comma separated)" name="allergens" defaultValue={p?.allergens.join(", ")} />
        <Field label="Dietary tags (comma separated)" name="dietary" defaultValue={p?.dietary.join(", ")} />
      </div>
      <Check label="Visible in shop" name="is_active" defaultChecked={p?.is_active ?? false} />
    </>
  );
}
