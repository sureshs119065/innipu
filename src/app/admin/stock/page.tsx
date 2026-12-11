import { Banner, Btn, Card, Field, one, Pill, type SP } from "@/components/admin/ui";
import { addBatch, deleteBatch, setBatchQty, setVariantStock } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth";
import { getAdminClient } from "@/lib/supabase/admin";
import { formatDate } from "@/lib/order-status";

type B = { id: string; batch_code: string; made_on: string; expires_on: string; qty_on_hand: number; qty_reserved: number };
type V = { id: string; sku: string; label: string; products: { name: string } | null; batches: B[] };

const LOW = 10;

export default async function AdminStock({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const lowOnly = one(sp.low) === "1";
  const { data } = await getAdminClient()
    .from("variants")
    .select("id,sku,label,products(name),batches(id,batch_code,made_on,expires_on,qty_on_hand,qty_reserved)")
    .order("sku");
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const rows = ((data ?? []) as unknown as V[]).map((v) => {
    const live = v.batches.filter((b) => b.expires_on > today);
    return { ...v, available: live.reduce((n, b) => n + b.qty_on_hand - b.qty_reserved, 0), reserved: live.reduce((n, b) => n + b.qty_reserved, 0) };
  });
  const list = lowOnly ? rows.filter((r) => r.available < LOW) : rows;
  const inAWeek = new Date(Date.now() + 7 * 86400e3).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  return (
    <div className="space-y-4">
      <h1 className="font-display text-4xl font-extrabold">Stock &amp; batches</h1>
      <Banner ok={one(sp.ok)} error={one(sp.error)} />

      <Card title="Add batch">
        <form action={addBatch} className="grid gap-3 md:grid-cols-3">
          <label className="block md:col-span-3">
            <span className="label">Variant</span>
            <select className="field" name="variant_id" required>
              {rows.map((v) => <option key={v.id} value={v.id}>{v.products?.name} · {v.label} ({v.sku})</option>)}
            </select>
          </label>
          <Field label="Batch code" name="batch_code" required />
          <Field label="Made on" name="made_on" type="date" required defaultValue={today} />
          <Field label="Best before" name="expires_on" type="date" required />
          <Field label="Quantity" name="qty" type="number" min={0} required />
          <div className="flex items-end"><Btn>Add batch</Btn></div>
        </form>
      </Card>

      <div className="flex gap-2">
        <Pill href="/admin/stock" active={!lowOnly}>All</Pill>
        <Pill href="/admin/stock?low=1" active={lowOnly}>Low stock (&lt; {LOW})</Pill>
      </div>

      <ul className="space-y-3">
        {list.map((v) => (
          <li key={v.id} className="rounded-card bg-white shadow-sm ring-1 ring-ink/10 p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-semibold">{v.products?.name} · {v.label} <span className="text-sm text-ink/70">{v.sku}</span></p>
              <p className={`rounded-full px-3 py-0.5 text-sm font-semibold ${v.available < LOW ? "bg-flavor-halwa text-ink" : "bg-silk-400 text-ink"}`}>
                {v.available} available{v.reserved ? ` · ${v.reserved} reserved` : ""}
              </p>
            </div>
            <form action={setVariantStock} className="mt-3 flex flex-wrap items-center gap-2">
              <input type="hidden" name="variant_id" value={v.id} />
              <input type="hidden" name="return_to" value="/admin/stock" />
              <label className="text-sm font-medium" htmlFor={`set-${v.id}`}>Set stock to</label>
              <input id={`set-${v.id}`} className="field w-28" name="qty" type="number" min={0} defaultValue={v.available} />
              <Btn tone="ghost">Update stock</Btn>
            </form>
            {v.batches.length > 0 && (
              <ul className="mt-3 space-y-2">
                {v.batches.sort((a, b) => a.expires_on.localeCompare(b.expires_on)).map((b) => {
                  const expired = b.expires_on <= today;
                  return (
                    <li key={b.id} className={`flex flex-wrap items-center gap-2 rounded-2xl bg-ink/5 p-3 text-base ${expired ? "opacity-60" : ""}`}>
                      <span className="min-w-[140px] flex-1">
                        <span className="font-semibold">{b.batch_code}</span>
                        <span className="block text-sm text-ink/70">
                          Best before {formatDate(b.expires_on)}{expired ? " · expired" : b.expires_on <= inAWeek ? " · expires soon" : ""}{b.qty_reserved ? ` · ${b.qty_reserved} reserved` : ""}
                        </span>
                      </span>
                      <form action={setBatchQty} className="flex items-center gap-2">
                        <input type="hidden" name="id" value={b.id} />
                        <input className="field w-24" name="qty" type="number" min={b.qty_reserved} defaultValue={b.qty_on_hand} aria-label={`On hand for ${b.batch_code}`} />
                        <Btn tone="ghost">Save</Btn>
                      </form>
                      {b.qty_reserved === 0 && (
                        <form action={deleteBatch}><input type="hidden" name="id" value={b.id} /><Btn tone="danger">Delete</Btn></form>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
