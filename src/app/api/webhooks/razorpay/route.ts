import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/razorpay/server";
import { settlePayment } from "@/lib/checkout/orders";
import { getAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

type Entity = { id: string; order_id: string; amount: number; error_description?: string };
type Body = {
  event: string;
  payload?: { payment?: { entity: Entity }; order?: { entity: { id: string; amount_paid?: number; amount: number } } };
};

export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature"))) {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }
  let body: Body;
  try {
    body = JSON.parse(raw) as Body;
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }

  const sb = getAdminClient();
  const eventId = req.headers.get("x-razorpay-event-id");
  if (eventId) {
    const { error } = await sb.from("webhook_events").insert({ id: eventId, event: body.event });
    if (error?.code === "23505") return NextResponse.json({ ok: true, duplicate: true });
  }

  try {
    const pay = body.payload?.payment?.entity;
    if (pay && (body.event === "payment.captured" || body.event === "order.paid")) {
      await settlePayment({
        providerOrderId: pay.order_id,
        providerPaymentId: pay.id,
        amountPaise: pay.amount,
        verified: true,
        raw: body,
      });
    } else if (pay && body.event === "payment.failed") {
      const { error } = await sb
        .from("payments")
        .update({ status: "failed", failure_reason: pay.error_description ?? "payment failed", raw: body })
        .eq("provider_order_id", pay.order_id)
        .neq("status", "captured");
      if (error) throw error;
    }
  } catch {
    // Forget the event id so Razorpay's retry is processed instead of being skipped as a duplicate.
    if (eventId) await sb.from("webhook_events").delete().eq("id", eventId);
    return NextResponse.json({ error: "processing failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
