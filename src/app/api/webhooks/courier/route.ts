import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { getAdminClient } from "@/lib/supabase/admin";
import { mapShipStatus } from "@/lib/shiprocket/client";
import { applyTracking } from "@/lib/account/tracking";

export const runtime = "nodejs";

/**
 * Shiprocket status webhook. The path avoids the word "shiprocket" on purpose: Shiprocket rejects webhook URLs containing it.
 * Shiprocket sends the token you set in its panel in the x-api-key header.
 */
type Payload = {
  awb?: string | null;
  courier_name?: string | null;
  current_status?: string | null;
  shipment_status?: string | null;
  order_id?: string | number | null;
  sr_order_id?: string | number | null;
  etd?: string | null;
  scans?: { date?: string; activity?: string; location?: string; "sr-status-label"?: string }[] | null;
};

function tokenOk(header: string | null): boolean {
  const secret = process.env.SHIPROCKET_WEBHOOK_TOKEN;
  if (!secret || !header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!tokenOk(req.headers.get("x-api-key"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const p = (await req.json().catch(() => null)) as Payload | null;
  if (!p || typeof p !== "object") return NextResponse.json({ error: "bad json" }, { status: 400 });

  const sb = getAdminClient();
  try {
    // Our order number is what we sent Shiprocket as order_id; sr_order_id is Shiprocket's own id.
    let orderId: string | null = null;
    if (p.order_id) {
      const { data } = await sb.from("orders").select("id").eq("order_number", String(p.order_id)).maybeSingle();
      orderId = data?.id ?? null;
    }
    if (!orderId && p.sr_order_id) {
      const { data } = await sb.from("shipments").select("order_id").eq("provider_order_id", String(p.sr_order_id)).limit(1).maybeSingle();
      orderId = data?.order_id ?? null;
    }
    if (!orderId) return NextResponse.json({ ok: true, ignored: "unknown order" });

    const { data: s } = await sb.from("shipments").select("id,status,shipped_at,tracking_url").eq("order_id", orderId).order("created_at").limit(1).maybeSingle();
    if (!s) return NextResponse.json({ ok: true, ignored: "no shipment" });

    const label = p.current_status || p.shipment_status || "";
    const awb = p.awb || null;
    const edd = p.etd && /^\d{4}-\d{2}-\d{2}/.test(p.etd) ? p.etd.slice(0, 10) : null;
    // Scans are oldest first; the app shows the newest first.
    const events = (p.scans ?? [])
      .slice(-20)
      .reverse()
      .map((x) => ({ at: x.date ?? "", text: x.activity ?? x["sr-status-label"] ?? "", place: x.location ?? "" }));

    await applyTracking(orderId, s, {
      status: mapShipStatus(label),
      awb,
      courier: p.courier_name || null,
      url: s.tracking_url || (awb ? `https://shiprocket.co/tracking/${encodeURIComponent(awb)}` : null),
      edd,
      events,
    });
    return NextResponse.json({ ok: true });
  } catch {
    // A non-200 makes Shiprocket retry later.
    return NextResponse.json({ error: "processing failed" }, { status: 500 });
  }
}
