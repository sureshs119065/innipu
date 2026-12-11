const BASE = "https://apiv2.shiprocket.in/v1/external";

let token: { value: string; at: number } | null = null;

export function shiprocketConfigured(): boolean {
  return Boolean(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD);
}

async function login(): Promise<string> {
  const res = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: process.env.SHIPROCKET_EMAIL, password: process.env.SHIPROCKET_PASSWORD }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Shiprocket login failed (${res.status})`);
  const json = (await res.json()) as { token: string };
  token = { value: json.token, at: Date.now() };
  return json.token;
}

async function call<T>(path: string, init?: RequestInit, retry = true): Promise<T> {
  const t = token && Date.now() - token.at < 8 * 24 * 3600 * 1000 ? token.value : await login();
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}`, ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  if (res.status === 401 && retry) {
    token = null;
    return call<T>(path, init, false);
  }
  if (!res.ok) throw new Error(`Shiprocket ${path} failed (${res.status})`);
  return (await res.json()) as T;
}

export type Serviceability = { serviceable: boolean; transitDays: number | null; codAvailable: boolean };

export async function getServiceability(pickup: string, delivery: string, weightKg: number, cod: boolean): Promise<Serviceability> {
  const qs = new URLSearchParams({
    pickup_postcode: pickup,
    delivery_postcode: delivery,
    weight: weightKg.toFixed(2),
    cod: cod ? "1" : "0",
  });
  const json = await call<{
    data?: { available_courier_companies?: { estimated_delivery_days?: string | number; cod?: number }[] };
  }>(`/courier/serviceability/?${qs}`);
  const list = json.data?.available_courier_companies ?? [];
  if (list.length === 0) return { serviceable: false, transitDays: null, codAvailable: false };
  const days = list.map((c) => Number(c.estimated_delivery_days)).filter((n) => Number.isFinite(n) && n > 0);
  return {
    serviceable: true,
    transitDays: days.length ? Math.min(...days) : null,
    codAvailable: list.some((c) => c.cod === 1),
  };
}

export type ShipmentOrder = {
  orderNumber: string;
  createdAt: string;
  name: string;
  phone: string;
  email: string | null;
  address1: string;
  address2: string;
  town: string;
  state: string;
  pincode: string;
  cod: boolean;
  subtotalPaise: number;
  weightKg: number;
  items: { name: string; sku: string; units: number; unitPaise: number }[];
};

export async function createShiprocketOrder(o: ShipmentOrder): Promise<{ orderId: string; shipmentId: string }> {
  const json = await call<{ order_id: number; shipment_id: number }>("/orders/create/adhoc", {
    method: "POST",
    body: JSON.stringify({
      order_id: o.orderNumber,
      order_date: o.createdAt.slice(0, 16).replace("T", " "),
      pickup_location: process.env.SHIPROCKET_PICKUP_LOCATION || "Primary",
      billing_customer_name: o.name,
      billing_last_name: "",
      billing_address: o.address1,
      billing_address_2: o.address2,
      billing_city: o.town,
      billing_pincode: o.pincode,
      billing_state: o.state,
      billing_country: "India",
      billing_email: o.email || "noreply@motherselect.in",
      billing_phone: o.phone,
      shipping_is_billing: true,
      order_items: o.items.map((i) => ({ name: i.name, sku: i.sku, units: i.units, selling_price: (i.unitPaise / 100).toFixed(2) })),
      payment_method: o.cod ? "COD" : "Prepaid",
      sub_total: Math.round(o.subtotalPaise / 100),
      length: 20,
      breadth: 15,
      height: 10,
      weight: o.weightKg,
    }),
  });
  return { orderId: String(json.order_id), shipmentId: String(json.shipment_id) };
}

export type ShipStatus = "pending" | "picked_up" | "in_transit" | "out_for_delivery" | "delivered" | "returned" | "cancelled";

export type Tracking = {
  status: ShipStatus;
  awb: string | null;
  courier: string | null;
  url: string | null;
  edd: string | null;
  events: { at: string; text: string; place: string }[];
};

export function mapShipStatus(raw: string): ShipStatus {
  const s = raw.toUpperCase();
  if (s.includes("RTO") || s.includes("RETURN")) return "returned";
  if (s.includes("CANCEL")) return "cancelled";
  if (s.includes("UNDELIVERED")) return "in_transit";
  if (s.includes("OUT FOR DELIVERY")) return "out_for_delivery";
  if (s.includes("DELIVERED")) return "delivered";
  if (s.includes("PICKED UP")) return "picked_up";
  if (s.includes("TRANSIT") || s.includes("SHIPPED") || s.includes("REACHED") || s.includes("DISPATCH")) return "in_transit";
  return "pending";
}

type TrackData = {
  track_url?: string;
  shipment_track?: { awb_code?: string; courier_name?: string; current_status?: string; edd?: string | null }[];
  shipment_track_activities?: { date?: string; activity?: string; location?: string }[] | null;
};

export async function trackShipment(shipmentId: string): Promise<Tracking | null> {
  const json = await call<{ tracking_data?: TrackData } & Record<string, unknown>>(`/courier/track/shipment/${encodeURIComponent(shipmentId)}`);
  const td: TrackData | undefined =
    json.tracking_data ?? (Object.values(json)[0] as { tracking_data?: TrackData } | undefined)?.tracking_data;
  const head = td?.shipment_track?.[0];
  if (!td || !head) return null;
  const edd = head.edd && /^\d{4}-\d{2}-\d{2}/.test(head.edd) ? head.edd.slice(0, 10) : null;
  return {
    status: mapShipStatus(head.current_status ?? ""),
    awb: head.awb_code || null,
    courier: head.courier_name || null,
    url: td.track_url || null,
    edd,
    events: (td.shipment_track_activities ?? []).slice(0, 20).map((a) => ({ at: a.date ?? "", text: a.activity ?? "", place: a.location ?? "" })),
  };
}
