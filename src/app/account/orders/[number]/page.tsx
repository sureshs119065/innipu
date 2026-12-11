import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ChevronLeft } from "lucide-react";
import { ReviewForm } from "@/components/account/Forms";
import { ReorderButton, type ReorderItem } from "@/components/account/ReorderButton";
import { requireUser } from "@/lib/auth";
import { getServerClient } from "@/lib/supabase/server";
import { getPublicClient } from "@/lib/supabase/public";
import { syncShipment } from "@/lib/account/tracking";
import { formatINR } from "@/lib/format";
import { formatDate, ORDER_STATUS, SHIP_STATUS } from "@/lib/order-status";
import type { FlavorSlug } from "@/types/shop";

export const metadata: Metadata = { title: "Order | Mother Select", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Item = {
  id: string; variant_id: string | null; product_name: string; variant_label: string; quantity: number; line_total_paise: number;
  variants: { id: string; product_id: string; price_paise: number; label: string; is_active: boolean; products: { slug: string; name: string; flavor: FlavorSlug | null } | null } | null;
};
type Ship = { status: string; awb_code: string | null; courier_name: string | null; tracking_url: string | null; estimated_delivery: string | null; events: { at: string; text: string; place: string }[] };
type Order = {
  id: string; order_number: string; status: string; created_at: string; payment_method: string | null; total_paise: number; gift_message: string | null;
  shipping_address: { full_name: string; line1: string; line2?: string; town: string; state: string; pincode: string };
  order_items: Item[]; shipments: Ship[];
};

const STEPS = ["Placed", "Confirmed", "Shipped", "Out for delivery", "Delivered"];

function stepIndex(o: Order): number {
  const ship = o.shipments[0]?.status;
  if (o.status === "delivered" || ship === "delivered") return 4;
  if (ship === "out_for_delivery") return 3;
  if (o.status === "shipped" || ship === "picked_up" || ship === "in_transit") return 2;
  if (o.status === "paid" || o.status === "processing") return 1;
  return 0;
}

export default async function AccountOrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const user = await requireUser(`/account/orders/${number}`);
  const sb = await getServerClient();
  const load = async () =>
    (
      await sb
        .from("orders")
        .select("id,order_number,status,created_at,payment_method,total_paise,gift_message,shipping_address,order_items(id,variant_id,product_name,variant_label,quantity,line_total_paise,variants(id,product_id,price_paise,label,is_active,products(slug,name,flavor))),shipments(status,awb_code,courier_name,tracking_url,estimated_delivery,events)")
        .eq("order_number", number)
        .eq("user_id", user.id)
        .maybeSingle()
    ).data as unknown as Order | null;

  let o = await load();
  if (!o) notFound();
  if (o.shipments.length && (await syncShipment(o.id))) o = (await load())!;

  // Reorder: loose items only, today's price, in stock.
  const loose = o.order_items.filter((i) => i.variants?.products && i.variants.is_active && !i.variant_label.endsWith("(gift box)"));
  const ids = [...new Set(loose.map((i) => i.variants!.id))];
  const stock = new Map<string, number>();
  if (ids.length) {
    const { data } = await getPublicClient()!.from("variant_stock").select("variant_id,available_qty").in("variant_id", ids);
    data?.forEach((r) => stock.set(r.variant_id, r.available_qty));
  }
  const byVariant = new Map<string, ReorderItem>();
  for (const i of loose) {
    const v = i.variants!;
    if ((stock.get(v.id) ?? 0) <= 0) continue;
    const prev = byVariant.get(v.id);
    if (prev) prev.qty += i.quantity;
    else byVariant.set(v.id, { variantId: v.id, productSlug: v.products!.slug, name: v.products!.name, label: v.label, flavor: v.products!.flavor, unitPaise: v.price_paise, qty: i.quantity });
  }
  const reorder = [...byVariant.values()].map((r) => ({ ...r, qty: Math.min(r.qty, stock.get(r.variantId) ?? r.qty) }));
  const skipped = o.order_items.filter((i) => i.variant_id).length - o.order_items.filter((i) => byVariant.has(i.variant_id ?? "")).length;

  // Reviews: delivered orders only (RLS checks again on insert).
  const products = new Map<string, string>();
  if (o.status === "delivered") o.order_items.forEach((i) => i.variants?.products && products.set(i.variants.product_id, i.variants.products.name));
  const { data: mine } = products.size
    ? await sb.from("reviews").select("product_id,rating,title,body,is_approved").eq("user_id", user.id).in("product_id", [...products.keys()])
    : { data: [] };

  const ship = o.shipments[0];
  const step = stepIndex(o);
  const ended = o.status === "cancelled" || o.status === "refunded";
  const a = o.shipping_address;

  return (
    <div className="mx-auto max-w-screen-sm px-4 pb-12 pt-4">
      <Link href="/account" className="inline-flex min-h-touch items-center gap-1 text-base font-medium text-silk-700"><ChevronLeft size={20} aria-hidden /> Account</Link>
      <h1 className="font-display text-4xl font-extrabold">{o.order_number}</h1>
      <p className="mt-1 text-base text-ink/80">{formatDate(o.created_at, true)} · {formatINR(o.total_paise)}</p>

      <section className="mt-5 rounded-card bg-white shadow-sm ring-1 ring-ink/10 p-5" aria-labelledby="track-h">
        <h2 id="track-h" className="font-display text-2xl font-bold">Tracking</h2>
        {ended ? (
          <p className="mt-2 text-lg" role="status">{ORDER_STATUS[o.status]}</p>
        ) : (
          <ol className="mt-4 space-y-3">
            {STEPS.map((label, i) => (
              <li key={label} className="flex items-center gap-3 text-base" aria-current={i === step ? "step" : undefined}>
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${i <= step ? "bg-silk-400 text-ink" : "border border-ink/30"}`}>
                  {i <= step ? <Check size={18} aria-hidden /> : null}
                </span>
                <span className={i === step ? "font-semibold" : i < step ? "" : "text-ink/60"}>{label}</span>
              </li>
            ))}
          </ol>
        )}
        {ship && (
          <div className="mt-4 space-y-1 border-t border-ink/10 pt-3 text-base">
            <p>{SHIP_STATUS[ship.status] ?? ship.status}{ship.courier_name ? ` · ${ship.courier_name}` : ""}{ship.awb_code ? ` · AWB ${ship.awb_code}` : ""}</p>
            {ship.estimated_delivery && <p className="text-ink/80">Expected by {formatDate(ship.estimated_delivery)}</p>}
            {ship.tracking_url && <a href={ship.tracking_url} rel="noopener noreferrer" target="_blank" className="inline-flex min-h-touch items-center font-semibold text-silk-700 underline">Courier tracking page</a>}
            {ship.events?.length > 0 && (
              <ul className="mt-2 space-y-2 text-sm text-ink/80">
                {ship.events.slice(0, 6).map((e, i) => <li key={i}><span className="text-ink/60">{e.at}</span> · {e.text}{e.place ? `, ${e.place}` : ""}</li>)}
              </ul>
            )}
          </div>
        )}
      </section>

      <section className="mt-4 rounded-card bg-white shadow-sm ring-1 ring-ink/10 p-5" aria-labelledby="items-h">
        <h2 id="items-h" className="mb-3 font-display text-2xl font-bold">Items</h2>
        <ul className="space-y-1 text-base">
          {o.order_items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3">
              <span>{i.product_name} <span className="text-ink/70">{i.variant_label} × {i.quantity}</span></span>
              <span>{formatINR(i.line_total_paise)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 border-t border-ink/10 pt-3 text-base text-ink/80">
          To {a.full_name}, {a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.town} {a.pincode}
        </p>
        <div className="mt-4"><ReorderButton items={reorder} skipped={Math.max(0, skipped)} /></div>
      </section>

      {products.size > 0 && (
        <section className="mt-4 space-y-4" aria-labelledby="review-h">
          <h2 id="review-h" className="font-display text-2xl font-bold">Review your sweets</h2>
          {[...products].map(([pid, name]) => {
            const r = mine?.find((x) => x.product_id === pid);
            return (
              <div key={pid} className="rounded-card bg-white shadow-sm ring-1 ring-ink/10 p-5">
                <ReviewForm productId={pid} productName={name} existing={r ?? undefined} />
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
