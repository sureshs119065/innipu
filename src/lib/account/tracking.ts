import { getAdminClient } from "@/lib/supabase/admin";
import { shiprocketConfigured, trackShipment, type ShipStatus, type Tracking } from "@/lib/shiprocket/client";
import { mergeStatus } from "@/lib/account/ship-rank";
import { notifyShipmentUpdate } from "@/lib/notify";

const FINAL = ["delivered", "returned", "cancelled"];
const COOLDOWN_MS = 30 * 60 * 1000;

type ShipRow = { id: string; status: ShipStatus; shipped_at: string | null };

/**
 * Saves a tracking update on the shipment, moves the order to shipped or delivered, and sends the
 * "shipped" or "delivered" email exactly once (only the call that actually moves the order sends it).
 * Used by the courier webhook and by the pull sync below. Returns true if the shipment status changed.
 */
export async function applyTracking(orderId: string, s: ShipRow, t: Tracking & { url: string | null }): Promise<boolean> {
  const sb = getAdminClient();
  const now = new Date().toISOString();
  const status = mergeStatus(s.status, t.status);

  const { error } = await sb
    .from("shipments")
    .update({
      status,
      ...(t.awb ? { awb_code: t.awb } : {}),
      ...(t.courier ? { courier_name: t.courier } : {}),
      ...(t.url ? { tracking_url: t.url } : {}),
      ...(t.edd ? { estimated_delivery: t.edd } : {}),
      ...(t.events.length ? { events: t.events } : {}),
      last_synced_at: now,
      ...(status !== "pending" && !s.shipped_at ? { shipped_at: now } : {}),
      ...(status === "delivered" ? { delivered_at: now } : {}),
    })
    .eq("id", s.id);
  if (error) throw new Error("shipment update failed");

  if (["picked_up", "in_transit", "out_for_delivery"].includes(status)) {
    const { data } = await sb.from("orders").update({ status: "shipped" }).eq("id", orderId).in("status", ["paid", "processing"]).select("id");
    if (data?.length) await notifyShipmentUpdate(orderId, "shipped");
  } else if (status === "delivered") {
    const { data } = await sb.from("orders").update({ status: "delivered" }).eq("id", orderId).in("status", ["paid", "processing", "shipped"]).select("id");
    if (data?.length) {
      await sb.from("payments").update({ status: "captured" }).eq("order_id", orderId).eq("method", "cod").eq("status", "created");
      await notifyShipmentUpdate(orderId, "delivered");
    }
  }
  return status !== s.status;
}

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
    return await applyTracking(orderId, s as ShipRow, t);
  } catch {
    await sb.from("shipments").update({ last_synced_at: now }).eq("id", s.id);
    return false;
  }
}
