import { Banner, Btn, Card, Field, one, type SP } from "@/components/admin/ui";
import { saveCoupon, toggleCoupon } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth";
import { getAdminClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/format";
import { formatDate } from "@/lib/order-status";

export default async function AdminCoupons({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const { data } = await getAdminClient()
    .from("coupons")
    .select("id,code,description,discount_type,value,min_order_paise,max_discount_paise,expires_at,usage_limit,used_count,is_active")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-4">
      <h1 className="font-display text-4xl font-extrabold">Coupons</h1>
      <Banner ok={one(sp.ok)} error={one(sp.error)} />

      <Card title="New coupon">
        <form action={saveCoupon} className="grid gap-3 md:grid-cols-3">
          <Field label="Code" name="code" required placeholder="DIWALI10" />
          <label className="block">
            <span className="label">Type</span>
            <select className="field" name="discount_type"><option value="percent">Percent off</option><option value="flat">Flat ₹ off</option></select>
          </label>
          <Field label="Value (% or ₹)" name="value" type="number" step="0.01" min={0.01} required />
          <Field label="Minimum order ₹" name="min_order" type="number" min={0} defaultValue={0} />
          <Field label="Max discount ₹ (optional)" name="max_discount" type="number" min={1} />
          <Field label="Usage limit (optional)" name="usage_limit" type="number" min={1} />
          <Field label="Expires on (optional)" name="expires_at" type="date" />
          <div className="md:col-span-2"><Field label="Description" name="description" maxLength={200} /></div>
          <div><Btn>Create coupon</Btn></div>
        </form>
      </Card>

      <ul className="grid gap-2 md:grid-cols-2">
        {(data ?? []).map((c) => {
          const expired = c.expires_at && Date.parse(c.expires_at) < Date.now();
          return (
            <li key={c.id} className="flex items-center gap-3 rounded-2xl bg-white shadow-sm ring-1 ring-ink/10 p-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{c.code} <span className="text-ink/70">{c.discount_type === "percent" ? `${c.value}% off` : `${formatINR(c.value)} off`}</span></p>
                <p className="text-sm text-ink/70">
                  Used {c.used_count}{c.usage_limit ? `/${c.usage_limit}` : ""}
                  {c.min_order_paise ? ` · min ${formatINR(c.min_order_paise)}` : ""}
                  {c.max_discount_paise ? ` · max ${formatINR(c.max_discount_paise)}` : ""}
                  {c.expires_at ? ` · ${expired ? "expired" : "till"} ${formatDate(c.expires_at)}` : ""}
                  {c.is_active ? "" : " · off"}
                </p>
              </div>
              <form action={toggleCoupon}>
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="active" value={c.is_active ? "0" : "1"} />
                <Btn tone="ghost">{c.is_active ? "Turn off" : "Turn on"}</Btn>
              </form>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
