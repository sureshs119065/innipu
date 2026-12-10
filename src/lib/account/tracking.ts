import { getAdminClient } from "@/lib/supabase/admin";
import { shiprocketConfigured, trackShipment } from "@/lib/shiprocket/client";

const FINAL = ["delivered", "returned", "cancelled"];
const COOLDOWN_MS = 30 * 60 * 1000;

/** Pulls Shiprocket tracking into shipments and moves the order to shipped/delivered. Returns true if anything changed. */
export async function syncShipment(orderId: string, force = false): Promise<boolean> {
  if (!shiprocketConfigured()) return false;
  const sb = getAdminClient();
  const { data: s } = await sb
    .from("shipments")
    .select("id,provider_shipment_id,status,last_synced_at,shipped_at")
    .eq("order_id", orderId)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (!s?.provider_shipment_id) return false;
  if (!force && (FINAL.includes(s.status) || (s.last_synced_at && Date.now() - Date.parse(s.last_synced_at) < COOLDOWN_MS))) return false;

  const now = new Date().toISOString();
  try {
    const t = await trackShipment(s.provider_shipment_id);
    if (!t) {
      await sb.from("shipments").update({ last_synced_at: now }).eq("id", s.id);
      return false;
    }
    await sb
      .from("shipments")
      .update({
        status: t.status,
        awb_code: t.awb,
        courier_name: t.courier,
        tracking_url: t.url,
        estimated_delivery: t.edd,
        events: t.events,
        last_synced_at: now,
        ...(t.status !== "pending" && !s.shipped_at ? { shipped_at: now } : {}),
        ...(t.status === "delivered" ? { delivered_at: now } : {}),
      })
      .eq("id", s.id);
    if (["picked_up", "in_transit", "out_for_delivery"].includes(t.status)) {
      await sb.from("orders").update({ status: "shipped" }).eq("id", orderId).in("status", ["paid", "processing"]);
    } else if (t.status === "delivered") {
      await sb.from("orders").update({ status: "delivered" }).eq("id", orderId).in("status", ["paid", "processing", "shipped"]);
    }
    return t.status !== s.status;
  } catch {
    await sb.from("shipments").update({ last_synced_at: now }).eq("id", s.id);
    return false;
  }
}
