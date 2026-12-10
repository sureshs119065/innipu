export const ORDER_STATUS: Record<string, string> = {
  pending: "Waiting for payment",
  paid: "Paid",
  processing: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export const SHIP_STATUS: Record<string, string> = {
  pending: "Packing",
  picked_up: "Picked up",
  in_transit: "In transit",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  returned: "Returned",
  cancelled: "Cancelled",
};

export function formatDate(iso: string, withTime = false): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

export function statusTone(status: string): string {
  if (status === "delivered") return "bg-silk-400 text-ink";
  if (status === "cancelled" || status === "refunded") return "bg-flavor-halwa text-ink";
  if (status === "pending") return "bg-cream/80 text-ink";
  return "bg-flavor-mysore text-ink";
}
