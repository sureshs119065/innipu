"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { getAdminClient } from "@/lib/supabase/admin";
import { importPayloadSchema } from "@/lib/import/products";

export type ImportResult = { slug: string; ok: boolean; message: string };

const IST_MS = 5.5 * 3600 * 1000;
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Creates or updates products (matched by slug) and their sizes (matched by SKU). Re-validates everything on the server. */
export async function importProducts(payload: string): Promise<{ results: ImportResult[]; error?: string }> {
  await requireAdmin();
  let raw: unknown;
  try {
    raw = JSON.parse(payload);
  } catch {
    return { results: [], error: "The import data was not readable." };
  }
  const parsed = importPayloadSchema.safeParse(raw);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { results: [], error: `Invalid data: ${i.path.join(".")} ${i.message}` };
  }

  const sb = getAdminClient();
  const results: ImportResult[] = [];
  const madeMs = Date.now() + IST_MS;
  const batchCode = `IMP-${isoDay(madeMs).replace(/-/g, "")}`;

  for (const p of parsed.data) {
    const fail = (message: string) => results.push({ slug: p.slug, ok: false, message });
    try {
      const { data: existing } = await sb.from("products").select("id").eq("slug", p.slug).maybeSingle();
      const { data: taken } = await sb.from("variants").select("sku,product_id").in("sku", p.variants.map((v) => v.sku));
      const clash = (taken ?? []).find((t) => t.product_id !== existing?.id);
      if (clash) { fail(`SKU ${clash.sku} already belongs to another product.`); continue; }

      const row: Record<string, unknown> = {
        slug: p.slug, name: p.name, description: p.description, flavor: p.flavor, type: p.type, town: p.town, origin_shop: p.origin_shop,
        ingredients: p.ingredients, allergens: p.allergens, dietary: p.dietary, shelf_life_days: p.shelf_life_days,
        is_active: p.is_active, is_demo: false,
      };
      if (p.images.length) { row.image_url = p.images[0]; row.gallery = p.images.slice(1); }
      const prod = await sb.from("products").upsert(row, { onConflict: "slug" }).select("id").single();
      if (prod.error || !prod.data) { fail("Could not save the product."); continue; }

      const vrows = p.variants.map((v) => ({
        product_id: prod.data.id, sku: v.sku, label: v.label, weight_g: v.weight_g,
        price_paise: Math.round(v.price * 100), mrp_paise: Math.round(v.mrp * 100), gst_rate: v.gst_rate, is_active: true,
      }));
      const vs = await sb.from("variants").upsert(vrows, { onConflict: "sku" }).select("id,sku");
      if (vs.error || !vs.data) { fail("Product saved, but the sizes could not be saved."); continue; }

      const expires = isoDay(madeMs + p.shelf_life_days * 86_400_000);
      const batches = p.variants.flatMap((v) => {
        const id = vs.data.find((x) => x.sku === v.sku)?.id;
        return id && v.stock > 0 ? [{ variant_id: id, batch_code: batchCode, made_on: isoDay(madeMs), expires_on: expires, qty_on_hand: v.stock }] : [];
      });
      if (batches.length) {
        const b = await sb.from("batches").upsert(batches, { onConflict: "variant_id,batch_code", ignoreDuplicates: true });
        if (b.error) { fail("Product saved, but the stock could not be added."); continue; }
      }
      results.push({ slug: p.slug, ok: true, message: existing ? "Updated" : "Created" });
      revalidatePath(`/shop/${p.slug}`);
    } catch {
      fail("Something went wrong saving this product.");
    }
  }

  revalidateTag("catalog");
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/gift-box");
  revalidatePath("/admin/products");
  return { results };
}
