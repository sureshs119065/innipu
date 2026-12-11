import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Banner, Btn, Card, Check, Field, one, type SP } from "@/components/admin/ui";
import { ProductFields, type ProductRow } from "@/components/admin/ProductFields";
import { addBatch, deleteBatch, deleteProduct, saveProduct, saveVariant, setBatchQty } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth";
import { getAdminClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/format";
import { formatDate } from "@/lib/order-status";

type B = { id: string; batch_code: string; made_on: string; expires_on: string; qty_on_hand: number; qty_reserved: number };
type V = { id: string; sku: string; label: string; weight_g: number; price_paise: number; mrp_paise: number; gst_rate: number; is_active: boolean; batches: B[] };

const IST_MS = 5.5 * 3600 * 1000;
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

function VariantFields({ productId, v, stock }: { productId: string; v?: V; stock?: number }) {
  return (
    <>
      <input type="hidden" name="product_id" value={productId} />
      {v && <input type="hidden" name="id" value={v.id} />}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Field label="SKU" name="sku" required defaultValue={v?.sku} />
        <Field label="Label" name="label" required placeholder="250 g" defaultValue={v?.label} />
        <Field label="Weight (g)" name="weight_g" type="number" min={1} required defaultValue={v?.weight_g ?? 250} />
        <Field label="Price ₹" name="price" type="number" step="0.01" min={0} required defaultValue={v ? v.price_paise / 100 : ""} />
        <Field label="MRP ₹" name="mrp" type="number" step="0.01" min={0} required defaultValue={v ? v.mrp_paise / 100 : ""} />
        <Field label="GST %" name="gst_rate" type="number" step="0.01" min={0} max={28} required defaultValue={v?.gst_rate ?? 5} />
        <Field label="Stock available (packs)" name="stock" type="number" step={1} min={0} defaultValue={stock ?? ""} placeholder="0" />
      </div>
      <Check label="Active" name="is_active" defaultChecked={v?.is_active ?? true} />
    </>
  );
}

export default async function AdminProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data } = await getAdminClient()
    .from("products")
    .select("id,name,slug,description,flavor,type,town,origin_shop,ingredients,allergens,dietary,shelf_life_days,image_url,gallery,is_active,variants(id,sku,label,weight_g,price_paise,mrp_paise,gst_rate,is_active,batches(id,batch_code,made_on,expires_on,qty_on_hand,qty_reserved))")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const p = data as ProductRow & { variants: V[] };
  const now = Date.now() + IST_MS;
  const today = isoDay(now);
  const bestBefore = isoDay(now + p.shelf_life_days * 86_400_000);
  const batchCode = `B-${today.replace(/-/g, "")}-${new Date(now).toISOString().slice(11, 19).replace(/:/g, "")}`;
  // Same rule as the shop: expired batches do not count as sellable stock.
  const avail = (v: V) => v.batches.filter((b) => b.expires_on > today).reduce((n, b) => n + b.qty_on_hand - b.qty_reserved, 0);

  return (
    <div className="space-y-4">
      <Link href="/admin/products" className="inline-flex min-h-touch items-center gap-1 text-base font-medium text-silk-700"><ChevronLeft size={20} aria-hidden /> Products</Link>
      <h1 className="font-display text-4xl font-extrabold">{p.name}</h1>
      <Banner ok={one(sp.ok)} error={one(sp.error)} />

      <Card title="Details">
        <form action={saveProduct} className="space-y-3">
          <ProductFields p={p} />
          <div className="flex flex-wrap gap-2"><Btn>Save product</Btn><Link href={`/shop/${p.slug}`} className="chip">View in shop</Link></div>
        </form>
      </Card>

      <Card title="Sizes, prices and stock">
        <ul className="space-y-3">
          {p.variants.map((v) => {
            const back = `/admin/products/${p.id}`;
            const batches = [...v.batches].sort((x, y) => x.expires_on.localeCompare(y.expires_on));
            return (
              <li key={v.id} className="rounded-2xl bg-ink/5 p-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base">
                  <span className="font-semibold">{v.label}</span>
                  <span className="text-ink/70">{v.sku} · {formatINR(v.price_paise)}{v.is_active ? "" : " · inactive"}</span>
                  <span className={`ml-auto rounded-full px-3 py-0.5 text-sm font-semibold ${avail(v) > 0 ? "bg-silk-400" : "bg-flavor-halwa"}`}>{avail(v)} in stock</span>
                </div>

                <form action={saveVariant} className="mt-3 space-y-3">
                  <VariantFields productId={p.id} v={v} stock={avail(v)} />
                  <Btn>Save size, price and stock</Btn>
                </form>

                <details className="mt-4 border-t border-ink/10 pt-3">
                  <summary className="flex min-h-touch cursor-pointer items-center font-semibold text-silk-700">Batches and expiry dates ({batches.length})</summary>
                  {batches.length === 0 && <p className="mt-2 text-sm text-ink/70">No batches yet. Set the stock above or add a batch below.</p>}
                  <ul className="mt-2 space-y-2">
                    {batches.map((b) => {
                      const expired = b.expires_on <= today;
                      return (
                        <li key={b.id} className={`flex flex-wrap items-center gap-2 rounded-2xl bg-white p-3 text-base ${expired ? "opacity-60" : ""}`}>
                          <span className="min-w-[140px] flex-1">
                            <span className="font-semibold">{b.batch_code}</span>
                            <span className="block text-sm text-ink/70">
                              Best before {formatDate(b.expires_on)}{expired ? " · expired" : ""}{b.qty_reserved ? ` · ${b.qty_reserved} reserved` : ""}
                            </span>
                          </span>
                          <form action={setBatchQty} className="flex items-center gap-2">
                            <input type="hidden" name="id" value={b.id} />
                            <input type="hidden" name="return_to" value={back} />
                            <input className="field w-24" name="qty" type="number" min={b.qty_reserved} defaultValue={b.qty_on_hand} aria-label={`On hand for ${b.batch_code}`} />
                            <Btn tone="ghost">Save</Btn>
                          </form>
                          {b.qty_reserved === 0 && (
                            <form action={deleteBatch}>
                              <input type="hidden" name="id" value={b.id} />
                              <input type="hidden" name="return_to" value={back} />
                              <Btn tone="danger">Delete</Btn>
                            </form>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  <form action={addBatch} className="mt-4 grid gap-3 md:grid-cols-4">
                    <input type="hidden" name="variant_id" value={v.id} />
                    <input type="hidden" name="return_to" value={back} />
                    <Field label="Add a new batch (packs)" name="qty" type="number" min={1} required />
                    <Field label="Made on" name="made_on" type="date" required defaultValue={today} />
                    <Field label="Best before" name="expires_on" type="date" required defaultValue={bestBefore} />
                    <input type="hidden" name="batch_code" value={`${batchCode}-${v.label.replace(/[^A-Za-z0-9]/g, "")}`} />
                    <div className="flex items-end"><Btn tone="ghost">Add batch</Btn></div>
                  </form>
                </details>
              </li>
            );
          })}
        </ul>
        <details className="mt-4">
          <summary className="flex min-h-touch cursor-pointer items-center font-semibold text-silk-700">Add another size</summary>
          <form action={saveVariant} className="mt-3 space-y-3"><VariantFields productId={p.id} /><Btn>Add size</Btn></form>
        </details>
        <p className="mt-3 text-sm text-ink/70">Change the <b>Stock available</b> number and press save to correct the count in one step. Open <b>Batches</b> to edit a single batch or its expiry. The whole list is on <Link href="/admin/stock" className="underline">Stock & batches</Link>.</p>
      </Card>

      <Card title="Delete product">
        <p className="text-base text-ink/80">This removes the product, its sizes and its stock from the shop for good. Past orders keep their records. To take it off sale for a while, untick <b>Visible in shop</b> instead.</p>
        <form action={deleteProduct} className="mt-3 flex flex-wrap items-center gap-3">
          <input type="hidden" name="id" value={p.id} />
          <Check label={`Yes, delete ${p.name}`} name="confirm" />
          <Btn tone="danger">Delete product</Btn>
        </form>
      </Card>
    </div>
  );
}
