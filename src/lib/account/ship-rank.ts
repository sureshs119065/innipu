import type { ShipStatus } from "@/lib/shiprocket/client";

const RANK: Record<ShipStatus, number> = { pending: 0, picked_up: 1, in_transit: 2, out_for_delivery: 3, delivered: 4, returned: 5, cancelled: 5 };
const FINAL: ShipStatus[] = ["delivered", "returned", "cancelled"];

/**
 * Courier updates can arrive late or out of order. A shipment never moves backwards
 * and never leaves a final state (delivered, returned, cancelled).
 */
export function mergeStatus(current: ShipStatus, incoming: ShipStatus): ShipStatus {
  if (FINAL.includes(current)) return current;
  if (incoming === "returned" || incoming === "cancelled") return incoming;
  return RANK[incoming] >= RANK[current] ? incoming : current;
}
