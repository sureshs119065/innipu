import Link from "next/link";
import { Card } from "@/components/admin/ui";
import { getAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth";
import { formatINR } from "@/lib/format";

const SOLD = ["paid", "processing", "shipped", "delivered"];
const dayKey = (d: Date | string) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export default async function Dashboard() {
  await requireAdmin();
  const sb = getAdminClient();
  const since = new Date(Date.now() - 30 * 86400e3).toISOString();
  const [orders, items, toShip, refunds, pendingReviews, stock] = await Promise.all([
    sb.from("orders").select("total_paise,created_at").in("status", SOLD).gte("created_at", since),
    sb.from("order_items").select("product_name,quantity,line_total_paise,orders!inner(status,created_at)").in("orders.status", SOLD).gte("orders.created_at", since).not("variant_id", "is", null),
    sb.from("orders").select("id", { count: "exact", head: true }).in("status", ["paid", "processing"]),
    sb.from("payments").select("id", { count: "exact", head: true }).eq("needs_refund", true),
    sb.from("reviews").select("id", { count: "exact", head: true }).eq("is_approved", false),
    sb.from("variant_stock").select("variant_id,available_qty").lt("available_qty", 10),
  ]);

  const rows = orders.data ?? [];
  const today = dayKey(new Date());
  const sum = (days: number) => {
    const from = Date.now() - days * 86400e3;
    const list = rows.filter((o) => (days === 1 ? dayKey(o.created_at) === today : Date.parse(o.created_at) >= from));
    return { total: list.reduce((n, o) => n + o.total_paise, 0), count: list.length };
  };
  const stats = [["Today", sum(1)], ["7 days", sum(7)], ["30 days", sum(30)]] as const;
  const aov = stats[2][1].count ? Math.round(stats[2][1].total / stats[2][1].count) : 0;

  const days = Array.from({ length: 14 }, (_, i) => dayKey(new Date(Date.now() - (13 - i) * 86400e3)));
  const perDay = new Map(days.map((d) => [d, 0]));
  rows.forEach((o) => perDay.has(dayKey(o.created_at)) && perDay.set(dayKey(o.created_at), perDay.get(dayKey(o.created_at))! + o.total_paise));
  const peak = Math.max(1, ...perDay.values());

  const top = new Map<string, { qty: number; paise: number }>();
  (items.data ?? []).forEach((i) => {
    const t = top.get(i.product_name) ?? { qty: 0, paise: 0 };
    top.set(i.product_name, { qty: t.qty + i.quantity, paise: t.paise + i.line_total_paise });
  });
  const best = [...top].sort((a, b) => b[1].paise - a[1].paise).slice(0, 5);

  const alerts = [
    { href: "/admin/orders?status=paid", label: "Orders to ship", n: toShip.count ?? 0 },
    { href: "/admin/orders?refund=1", label: "Refunds needed", n: refunds.count ?? 0 },
    { href: "/admin/reviews", label: "Reviews to check", n: pendingReviews.count ?? 0 },
    { href: "/admin/stock?low=1", label: "Low stock variants", n: stock.data?.length ?? 0 },
  ];

  return (
    <div className="space-y-4">
      <h1 className="font-display text-4xl font-extrabold">Sales</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([label, s]) => (
          <Card key={label}>
            <p className="text-sm text-ink/70">{label}</p>
            <p className="font-display text-2xl font-extrabold">{formatINR(s.total)}</p>
            <p className="text-sm text-ink/70">{s.count} orders</p>
          </Card>
        ))}
        <Card>
          <p className="text-sm text-ink/70">Avg order (30d)</p>
          <p className="font-display text-2xl font-extrabold">{formatINR(aov)}</p>
        </Card>
      </div>

      <Card title="Last 14 days">
        <div className="flex h-36 items-end gap-1" role="img" aria-label="Daily sales for the last 14 days">
          {days.map((d) => (
            <div key={d} className="flex h-full flex-1 flex-col justify-end" title={`${d}: ${formatINR(perDay.get(d)!)}`}>
              <div className="rounded-t-md bg-silk-400" style={{ height: `${Math.max(2, (perDay.get(d)! / peak) * 100)}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs text-ink/60"><span>{days[0].slice(5)}</span><span>{days[13].slice(5)}</span></div>
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        <Card title="Needs attention">
          <ul className="space-y-2">
            {alerts.map((a) => (
              <li key={a.label}>
                <Link href={a.href} className="flex min-h-touch items-center justify-between rounded-2xl bg-ink/5 px-4 text-base">
                  {a.label}<span className={`rounded-full px-3 py-0.5 font-semibold ${a.n ? "bg-flavor-mysore text-ink" : "bg-ink/10"}`}>{a.n}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Top sweets (30d)">
          {best.length === 0 ? <p className="text-base text-ink/70">No sales yet.</p> : (
            <ol className="space-y-2 text-base">
              {best.map(([name, t]) => (
                <li key={name} className="flex justify-between gap-3"><span>{name} <span className="text-ink/70">× {t.qty}</span></span><span>{formatINR(t.paise)}</span></li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
}
