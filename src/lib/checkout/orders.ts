import { getAdminClient } from "@/lib/supabase/admin";
import { CheckoutError, type Quote } from "@/lib/checkout/pricing";
import { RESERVE_MINUTES } from "@/lib/checkout/constants";
import { createRazorpayOrder } from "@/lib/razorpay/server";
import { createShiprocketOrder, shiprocketConfigured } from "@/lib/shiprocket/client";
import { notifyOrderConfirmed } from "@/lib/notify";
import type { PlaceInput } from "@/lib/validators/checkout";

export type Placed = {
  orderNumber: string;
  token: string;
  razorpay: { keyId: string; orderId: string; amountPaise: number } | null;
};

export async function placeOrder(input: PlaceInput, quote: Quote, userId: string | null = null): Promise<Placed> {
  const sb = getAdminClient();
  const { data, error } = await sb.rpc("place_order", {
    p: {
      contact_email: input.email || "",
      contact_phone: input.phone,
      shipping_address: {
        full_name: input.name,
        phone: input.phone,
        line1: input.line1,
        line2: input.line2 ?? "",
        town: input.town,
        state: input.state,
        pincode: input.pincode,
      },
      subtotal: quote.subtotalPaise,
      discount: quote.discountPaise,
      shipping: quote.shippingPaise,
      tax: quote.taxPaise,
      total: quote.totalPaise,
      coupon_id: quote.couponId ?? "",
      coupon_code: quote.couponCode ?? "",
      gift_message: input.giftMessage ?? "",
      payment_method: input.method,
      reserve_minutes: RESERVE_MINUTES,
      items: quote.charges.map((c) => ({
        variant_id: c.variantId ?? "",
        product_name: c.productName,
        variant_label: c.variantLabel,
        sku: c.sku,
        unit_price: c.unitPaise,
        qty: c.qty,
        gst_rate: c.gstRate,
      })),
    },
  });
  if (error || !data) {
    const msg = error?.message ?? "";
    if (msg.includes("out_of_stock")) throw new CheckoutError("out_of_stock", "Some items just sold out. Please review your cart.", 409);
    if (msg.includes("coupon_unavailable")) throw new CheckoutError("coupon", "That coupon was just used up.", 409);
    throw new CheckoutError("server", "Could not place the order. Try again.", 500);
  }
  const placed = data as { order_id: string; order_number: string; access_token: string };
  if (userId) await sb.from("orders").update({ user_id: userId }).eq("id", placed.order_id);

  if (input.method === "cod") {
    await sb.from("payments").insert({
      order_id: placed.order_id,
      provider: "cod",
      method: "cod",
      status: "created",
      amount_paise: quote.totalPaise,
    });
    if (await sb.rpc("confirm_order", { p_order: placed.order_id }).then((r) => r.data === true)) {
      await finalizeOrder(placed.order_id);
      await notifyOrderConfirmed(placed.order_id);
    }
    return { orderNumber: placed.order_number, token: placed.access_token, razorpay: null };
  }

  try {
    const rz = await createRazorpayOrder(quote.totalPaise, placed.order_number);
    await sb.from("payments").insert({
      order_id: placed.order_id,
      method: input.method,
      status: "created",
      amount_paise: quote.totalPaise,
      provider_order_id: rz.id,
    });
    return {
      orderNumber: placed.order_number,
      token: placed.access_token,
      razorpay: { keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!, orderId: rz.id, amountPaise: quote.totalPaise },
    };
  } catch {
    await sb.rpc("release_order", { p_order: placed.order_id });
    throw new CheckoutError("payment", "Could not start the payment. Try again.", 502);
  }
}

type Settle = { providerOrderId: string; providerPaymentId: string; amountPaise: number; verified: boolean; raw?: unknown };

/** Idempotent. Safe to call from both the browser verify step and the webhook. */
export async function settlePayment(s: Settle): Promise<"confirmed" | "already" | "refund_needed" | "unknown"> {
  const sb = getAdminClient();
  const { data: pay } = await sb
    .from("payments")
    .select("id,order_id,status,amount_paise")
    .eq("provider_order_id", s.providerOrderId)
    .maybeSingle();
  if (!pay) return "unknown";
  if (pay.amount_paise !== s.amountPaise) {
    await sb.from("payments").update({ status: "failed", failure_reason: "amount mismatch", raw: s.raw ?? null }).eq("id", pay.id);
    return "unknown";
  }

  if (pay.status !== "captured") {
    const { error } = await sb
      .from("payments")
      .update({ status: "captured", provider_payment_id: s.providerPaymentId, signature_verified: s.verified, raw: s.raw ?? null })
      .eq("id", pay.id);
    if (error) throw new Error("payment update failed");
  } else if (s.verified) {
    await sb.from("payments").update({ signature_verified: true }).eq("id", pay.id);
  }

  const { data: ok, error: confirmError } = await sb.rpc("confirm_order", { p_order: pay.order_id });
  if (confirmError) throw new Error("confirm_order failed");
  if (ok === true) {
    await finalizeOrder(pay.order_id);
    await notifyOrderConfirmed(pay.order_id);
    return "confirmed";
  }
  const { data: order } = await sb.from("orders").select("status").eq("id", pay.order_id).single();
  if (order?.status === "cancelled") {
    await sb.from("payments").update({ needs_refund: true, failure_reason: "paid after reservation expired" }).eq("id", pay.id);
    return "refund_needed";
  }
  return "already";
}

/** Creates the Shiprocket order once per order. Failures are swallowed so payment is never undone. */
export async function finalizeOrder(orderId: string): Promise<void> {
  if (!shiprocketConfigured()) return;
  const sb = getAdminClient();
  try {
    const { data: existing } = await sb.from("shipments").select("id").eq("order_id", orderId).limit(1);
    if (existing && existing.length) return;
    const { data: o } = await sb
      .from("orders")
      .select("order_number,created_at,contact_email,contact_phone,shipping_address,subtotal_paise,payment_method,order_items(product_name,variant_label,sku,unit_price_paise,quantity)")
      .eq("id", orderId)
      .single();
    if (!o) return;
    const a = o.shipping_address as { full_name: string; line1: string; line2: string; town: string; state: string; pincode: string };
    const items = o.order_items as { product_name: string; variant_label: string; sku: string; unit_price_paise: number; quantity: number }[];
    const res = await createShiprocketOrder({
      orderNumber: o.order_number,
      createdAt: o.created_at,
      name: a.full_name,
      phone: o.contact_phone,
      email: o.contact_email,
      address1: a.line1,
      address2: a.line2 ?? "",
      town: a.town,
      state: a.state,
      pincode: a.pincode,
      cod: o.payment_method === "cod",
      subtotalPaise: o.subtotal_paise,
      weightKg: Math.max(0.5, items.reduce((n, i) => n + i.quantity * 0.25, 0)),
      items: items.map((i) => ({ name: `${i.product_name} ${i.variant_label}`, sku: i.sku, units: i.quantity, unitPaise: i.unit_price_paise })),
    });
    await sb.from("shipments").insert({ order_id: orderId, provider_order_id: res.orderId, provider_shipment_id: res.shipmentId, status: "pending" });
  } catch {
    /* Retry from Admin > Orders. */
  }
}
