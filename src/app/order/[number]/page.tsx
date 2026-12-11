import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AutoRefresh } from "@/components/checkout/AutoRefresh";
import { getAdminClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/format";
import { waLink } from "@/lib/whatsapp";
import { syncShipment } from "@/lib/account/tracking";

export const metadata: Metadata = { title: "Your order | Mother Select", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const STATUS: Record<string, string> = {
  pending: "Waiting for payment",
  paid: "Paid. We are packing your order",
  processing: "Confirmed. We are packing your order",
  shipped: "On its way",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

type Row = {
  id: string; order_number: string; status: string; payment_method: string | null; subtotal_paise: number; discount_paise: number;
  shipping_paise: number; tax_paise: number; total_paise: number; gift_message: string | null;
  shipping_address: { full_name: string; line1: string; line2?: string; town: string; state: string; pincode: string };
  order_items: { id: string; product_name: string; variant_label: string; quantity: number; line_total_paise: number }[];
  shipments: { awb_code: string | null; courier_name: string | null; tracking_url: string | null }[];
};

export default async function OrderPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string }> }) {
  const { number } = await params;
  const { t } = await searchParams;
  if (!t || !/^[0-9a-f-]{36}$/i.test(t)) notFound();
  const load = async () => (await getAdminClient()
    .from("orders")
    .select("id,order_number,status,payment_method,subtotal_paise,discount_paise,shipping_paise,tax_paise,total_paise,gift_message,shipping_address,order_items(id,product_name,variant_label,quantity,line_total_paise),shipments(awb_code,courier_name,tracking_url)")
    .eq("order_number", number)
    .eq("access_token", t)
    .maybeSingle()).data as unknown as Row | null;
  let o = await load();
  if (!o) notFound();
  // Guests have no account page, so pull courier updates here (30 minute cooldown inside syncShipment).
  if (o.shipments.length && ["paid", "processing", "shipped"].includes(o.status) && (await syncShipment(o.id))) o = (await load()) ?? o;
  const a = o.shipping_address;
  const waiting = o.status === "pending" && o.payment_method !== "cod";
  const help = waLink(`Hi Mother Select, I need help with order ${o.order_number}.`);
  const track = o.shipments.find((s) => s.tracking_url || s.awb_code);

  return (
    <div className="mx-auto max-w-screen-sm px-4 pb-10 pt-6">
      {waiting && <AutoRefresh />}
      <p className="text-base text-silk-700">Order {o.order_number}</p>
      <h1 className="mt-1 font-display text-4xl font-extrabold">{o.status === "cancelled" ? "Order cancelled" : "Thank you"}</h1>
      <p className="mt-2 text-lg" role="status">{STATUS[o.status] ?? o.status}</p>
      {waiting && <p className="mt-2 text-base text-ink/80">If money was deducted from your account, your order will be confirmed automatically within a few minutes. This page refreshes by itself. If it is not confirmed in 30 minutes, the amount is refunded.</p>}

      {track && (
        <p className="mt-3 text-base">
          {track.courier_name ? `${track.courier_name}, ` : ""}
          {track.awb_code ? `AWB ${track.awb_code}` : ""}{" "}
          {track.tracking_url && (
            <a href={track.tracking_url} className="font-semibold text-silk-700 underline" rel="noopener noreferrer">Track shipment</a>
          )}
        </p>
      )}

      <section className="mt-6 rounded-card bg-white shadow-sm ring-1 ring-ink/10 p-5">
        <h2 className="mb-3 font-display text-2xl font-bold">Items</h2>
        <ul className="space-y-1 text-base">
          {o.order_items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3">
              <span>{i.product_name} <span className="text-ink/70">{i.variant_label} × {i.quantity}</span></span>
              <span>{formatINR(i.line_total_paise)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1 border-t border-ink/10 pt-3 text-base">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatINR(o.subtotal_paise)}</dd></div>
          {o.discount_paise > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>-{formatINR(o.discount_paise)}</dd></div>}
          <div className="flex justify-between"><dt>Shipping</dt><dd>{o.shipping_paise === 0 ? "Free" : formatINR(o.shipping_paise)}</dd></div>
          <div className="flex justify-between text-ink/70"><dt>GST included</dt><dd>{formatINR(o.tax_paise)}</dd></div>
          <div className="flex justify-between font-display text-xl font-extrabold"><dt>Total</dt><dd>{formatINR(o.total_paise)}</dd></div>
        </dl>
        <p className="mt-2 text-sm text-ink/70">Paid by {o.payment_method === "cod" ? "cash on delivery" : (o.payment_method ?? "").toUpperCase()}</p>
      </section>

      <section className="mt-4 rounded-card bg-white shadow-sm ring-1 ring-ink/10 p-5 text-base">
        <h2 className="mb-2 font-display text-2xl font-bold">Delivering to</h2>
        <p>{a.full_name}</p>
        <p>{a.line1}{a.line2 ? `, ${a.line2}` : ""}</p>
        <p>{a.town}, {a.state} {a.pincode}</p>
        {o.gift_message && <p className="mt-3 text-ink/80">Gift message: {o.gift_message}</p>}
      </section>

      {help && (
        <a href={help} target="_blank" rel="noopener noreferrer" className="mt-4 flex min-h-[52px] items-center justify-center rounded-full border-2 border-[#0B7A3E] px-6 font-display text-lg font-bold text-[#0B7A3E]">
          Ask about this order on WhatsApp
        </a>
      )}
      <Link href="/shop" className="pill-btn mt-6 bg-flavor-mysore text-ink">Keep shopping</Link>
    </div>
  );
}
