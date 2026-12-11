import { Banner, Btn, Card, Field, one, type SP } from "@/components/admin/ui";
import { saveShippingSettings } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth";
import { getShippingSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function AdminShipping({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const s = await getShippingSettings();
  return (
    <div className="space-y-4">
      <h1 className="font-display text-4xl font-extrabold">Shipping charges</h1>
      <Banner ok={one(sp.ok)} error={one(sp.error)} />
      <Card title="Delivery & COD">
        <form action={saveShippingSettings} className="grid gap-3 md:grid-cols-3">
          <Field label="Shipping charge ₹" name="flat" type="number" min={0} step="1" required defaultValue={s.flatPaise / 100} />
          <Field label="Free shipping above ₹ (0 = always free)" name="free_min" type="number" min={0} step="1" required defaultValue={s.freeMinPaise / 100} />
          <Field label="COD handling fee ₹" name="cod_fee" type="number" min={0} step="1" required defaultValue={s.codFeePaise / 100} />
          <div className="md:col-span-3"><Btn>Save</Btn></div>
        </form>
      </Card>
    </div>
  );
}
