import Link from "next/link";
import { Btn, one, Pill, type SP } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { getAdminClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/format";
import { formatDate, ORDER_STATUS, statusTone } from "@/lib/order-status";

const FILTERS = ["all", "paid", "processing", "shipped", "delivered", "pending", "cancelled", "refunded"];

export default async function AdminOrders({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = FILTERS.includes(one(sp.status)) ? one(sp.status) : "all";
  const q = one(sp.q).trim().replace(/[^A-Za-z0-9-]/g, "");
  const refund = one(sp.refund) === "1";

  const sb = getAdminClient();
  let query = sb.from("orders").select("id,order_number,status,total_paise,payment_method,created_at,contact_phone,shipping_address").order("created_at", { ascending: false }).limit(60);
  if (status !== "all") query = query.eq("status", status);
  if (q) query = /^\d{10}$/.test(q) ? query.eq("contact_phone", q) : query.ilike("order_number", `%${q}%`);
  if (refund) {
    const { data: p } = await sb.from("payments").select("order_id").eq("needs_refund", true);
    query = query.in("id", (p ?? []).map((x) => x.order_id).concat("00000000-0000-0000-0000-000000000000"));
  }
  const { data } = await query;

  return (
    <div className="space-y-4">
      <h1 className="font-display text-4xl font-extrabold">Orders</h1>
      <form className="flex gap-2" role="search">
        {status !== "all" && <input type="hidden" name="status" value={status} />}
        <input className="field" name="q" defaultValue={q} placeholder="Order number or mobile" aria-label="Search orders" />
        <Btn tone="ghost">Search</Btn>
      </form>
      <nav aria-label="Filter by status" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {FILTERS.map((f) => <Pill key={f} href={f === "all" ? "/admin/orders" : `/admin/orders?status=${f}`} active={!refund && f === status}>{f === "all" ? "All" : ORDER_STATUS[f]}</Pill>)}
        <Pill href="/admin/orders?refund=1" active={refund}>Refund needed</Pill>
      </nav>

      {!data?.length ? <p className="text-base text-ink/70">No orders found.</p> : (
        <ul className="grid gap-2 md:grid-cols-2">
          {data.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/orders/${o.id}`} className="flex min-h-touch items-center gap-3 rounded-2xl bg-white shadow-sm ring-1 ring-ink/10 p-4">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{o.order_number}</span>
                  <span className="block truncate text-sm text-ink/70">
                    {(o.shipping_address as { full_name?: string })?.full_name} · {formatDate(o.created_at, true)} · {formatINR(o.total_paise)} · {(o.payment_method ?? "").toUpperCase()}
                  </span>
                </span>
                <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${statusTone(o.status)}`}>{ORDER_STATUS[o.status]}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
