import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Banner, Btn, Card, Field, one, type SP } from "@/components/admin/ui";
import { cancelOrder, markRefunded, refreshTracking, retryShipment, saveTracking, setOrderStatus } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth";
import { getAdminClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/format";
import { formatDate, ORDER_STATUS, SHIP_STATUS, statusTone } from "@/lib/order-status";

type O = {
  id: string; order_number: string; status: string; created_at: string; contact_email: string | null; contact_phone: string; payment_method: string | null;
  subtotal_paise: number; discount_paise: number; shipping_paise: number; tax_paise: number; total_paise: number; coupon_code: string | null; gift_message: string | null;
  shipping_address: { full_name: string; line1: string; line2?: string; town: string; state: string; pincode: string };
  order_items: { id: string; product_name: string; variant_label: string; sku: string; quantity: number; line_total_paise: number; batches: { batch_code: string; expires_on: string } | null }[];
  payments: { id: string; provider: string; method: string; status: string; amount_paise: number; provider_payment_id: string | null; signature_verified: boolean; needs_refund: boolean; failure_reason: string | null }[];
  shipments: { provider: string; provider_order_id: string | null; status: string; awb_code: string | null; courier_name: string | null; tracking_url: string | null; events: { at: string; text: string }[] }[];
};

function Act({ action, id, children, tone, extra }: { action: (fd: FormData) => Promise<void>; id: string; children: React.ReactNode; tone?: "main" | "ghost" | "danger"; extra?: Record<string, string> }) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      {extra && Object.entries(extra).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <Btn tone={tone}>{children}</Btn>
    </form>
  );
}

export default async function AdminOrder({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data } = await getAdminClient()
    .from("orders")
    .select("id,order_number,status,created_at,contact_email,contact_phone,payment_method,subtotal_paise,discount_paise,shipping_paise,tax_paise,total_paise,coupon_code,gift_message,shipping_address,order_items(id,product_name,variant_label,sku,quantity,line_total_paise,batches(batch_code,expires_on)),payments(id,provider,method,status,amount_paise,provider_payment_id,signature_verified,needs_refund,failure_reason),shipments(provider,provider_order_id,status,awb_code,courier_name,tracking_url,events)")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const o = data as unknown as O;
  const a = o.shipping_address;
  const ship = o.shipments[0];
  const live = ["paid", "processing"].includes(o.status);

  return (
    <div className="space-y-4">
      <Link href="/admin/orders" className="inline-flex min-h-touch items-center gap-1 text-base font-medium text-silk-700"><ChevronLeft size={20} aria-hidden /> Orders</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-4xl font-extrabold">{o.order_number}</h1>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${statusTone(o.status)}`}>{ORDER_STATUS[o.status]}</span>
      </div>
      <p className="text-base text-ink/80">{formatDate(o.created_at, true)}</p>
      <Banner ok={one(sp.ok)} error={one(sp.error)} />

      <Card title="Actions">
        <div className="flex flex-wrap gap-2">
          {live && <Act action={setOrderStatus} id={o.id} extra={{ to: "shipped" }}>Mark shipped</Act>}
          {(live || o.status === "shipped") && <Act action={setOrderStatus} id={o.id} extra={{ to: "delivered" }}>Mark delivered</Act>}
          {live && !ship && <Act action={retryShipment} id={o.id} tone="ghost">Push to Shiprocket</Act>}
          {ship?.provider === "shiprocket" && <Act action={refreshTracking} id={o.id} tone="ghost">Refresh tracking</Act>}
          {(live || o.status === "pending") && <Act action={cancelOrder} id={o.id} tone="danger">Cancel order</Act>}
          {o.status === "cancelled" && o.payments.some((p) => p.status === "captured") && <Act action={markRefunded} id={o.id} tone="ghost">Mark refunded</Act>}
        </div>
        {o.payments.some((p) => p.needs_refund) && <p className="mt-3 text-base text-red-700">Refund this payment in the Razorpay dashboard, then mark it refunded.</p>}
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Items">
          <ul className="space-y-2 text-base">
            {o.order_items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3">
                <span>{i.product_name} <span className="text-ink/70">{i.variant_label} × {i.quantity}</span>
                  <span className="block text-sm text-ink/60">{i.sku}{i.batches ? ` · batch ${i.batches.batch_code}, best before ${formatDate(i.batches.expires_on)}` : ""}</span>
                </span>
                <span>{formatINR(i.line_total_paise)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-ink/10 pt-3 text-base">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatINR(o.subtotal_paise)}</dd></div>
            {o.discount_paise > 0 && <div className="flex justify-between"><dt>Discount {o.coupon_code ? `(${o.coupon_code})` : ""}</dt><dd>-{formatINR(o.discount_paise)}</dd></div>}
            <div className="flex justify-between"><dt>Shipping</dt><dd>{formatINR(o.shipping_paise)}</dd></div>
            <div className="flex justify-between text-ink/70"><dt>GST included</dt><dd>{formatINR(o.tax_paise)}</dd></div>
            <div className="flex justify-between font-bold"><dt>Total</dt><dd>{formatINR(o.total_paise)}</dd></div>
          </dl>
        </Card>

        <Card title="Customer">
          <p className="text-base">{a.full_name}, {o.contact_phone}</p>
          {o.contact_email && <p className="break-all text-base text-ink/80">{o.contact_email}</p>}
          <p className="mt-2 text-base text-ink/80">{a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.town}, {a.state} {a.pincode}</p>
          {o.gift_message && <p className="mt-2 text-base">Gift message: {o.gift_message}</p>}
        </Card>

        <Card title="Payments">
          {o.payments.length === 0 ? <p className="text-base text-ink/70">None</p> : (
            <ul className="space-y-2 text-base">
              {o.payments.map((p) => (
                <li key={p.id}>
                  <span className="font-semibold">{p.method.toUpperCase()} · {p.status}</span> · {formatINR(p.amount_paise)}
                  <span className="block text-sm text-ink/70">
                    {p.provider}{p.provider_payment_id ? ` · ${p.provider_payment_id}` : ""}{p.signature_verified ? " · signature verified" : ""}{p.failure_reason ? ` · ${p.failure_reason}` : ""}{p.needs_refund ? " · REFUND NEEDED" : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Shipment">
          {ship ? (
            <div className="space-y-1 text-base">
              <p>{SHIP_STATUS[ship.status] ?? ship.status} · {ship.provider}{ship.provider_order_id ? ` #${ship.provider_order_id}` : ""}</p>
              <p className="text-ink/80">{ship.courier_name ?? "Courier not assigned"}{ship.awb_code ? ` · AWB ${ship.awb_code}` : ""}</p>
              {ship.tracking_url && <a href={ship.tracking_url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-touch items-center text-silk-700 underline">Tracking page</a>}
              {ship.events?.slice(0, 3).map((e, i) => <p key={i} className="text-sm text-ink/70">{e.at} · {e.text}</p>)}
            </div>
          ) : <p className="text-base text-ink/70">Not created yet.</p>}
          <details className="mt-3">
            <summary className="flex min-h-touch cursor-pointer items-center font-semibold text-silk-700">Enter tracking manually</summary>
            <form action={saveTracking} className="mt-2 space-y-3">
              <input type="hidden" name="id" value={o.id} />
              <Field label="AWB" name="awb_code" required defaultValue={ship?.awb_code ?? ""} />
              <Field label="Courier" name="courier_name" defaultValue={ship?.courier_name ?? ""} />
              <Field label="Tracking URL" name="tracking_url" type="url" defaultValue={ship?.tracking_url ?? ""} />
              <Btn>Save tracking</Btn>
            </form>
          </details>
        </Card>
      </div>
    </div>
  );
}
