import { NextResponse } from "next/server";
import { readJson } from "@/lib/http";
import { allow } from "@/lib/rate-limit";
import { verifySchema } from "@/lib/validators/checkout";
import { verifyPaymentSignature } from "@/lib/razorpay/server";
import { settlePayment } from "@/lib/checkout/orders";
import { getAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await allow(req, "verify", 20, 600))) {
    return NextResponse.json({ error: "Too many attempts." }, { status: 429 });
  }
  const parsed = verifySchema.safeParse(await readJson(req));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const v = parsed.data;

  if (!verifyPaymentSignature(v.razorpay_order_id, v.razorpay_payment_id, v.razorpay_signature)) {
    return NextResponse.json({ error: "Payment could not be verified." }, { status: 400 });
  }

  const sb = getAdminClient();
  const { data: pay } = await sb
    .from("payments")
    .select("amount_paise,orders!inner(access_token,order_number)")
    .eq("provider_order_id", v.razorpay_order_id)
    .maybeSingle();
  const order = (pay as unknown as { amount_paise: number; orders: { access_token: string; order_number: string } } | null);
  if (!order || order.orders.access_token !== v.token) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  const result = await settlePayment({
    providerOrderId: v.razorpay_order_id,
    providerPaymentId: v.razorpay_payment_id,
    amountPaise: order.amount_paise,
    verified: true,
  });
  if (result === "refund_needed") {
    return NextResponse.json({ error: "Your payment arrived after the hold expired. It will be refunded.", orderNumber: order.orders.order_number }, { status: 409 });
  }
  return NextResponse.json({ ok: true, orderNumber: order.orders.order_number });
}
