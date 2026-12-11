import { getShippingSettings } from "@/lib/settings";
import { getAdminClient } from "@/lib/supabase/admin";
import { BOX_FEE_PAISE, BOX_PACK_G, BOX_SIZES } from "@/lib/shop/constants";
import {
  BOX_FEE_GST_RATE,
  COD_MAX_PAISE,
} from "@/lib/checkout/constants";
import { checkDelivery } from "@/lib/checkout/delivery";
import type { QuoteInput } from "@/lib/validators/checkout";
import type { QuoteResponse } from "@/types/checkout";

export class CheckoutError extends Error {
  constructor(public code: string, message: string, public status = 400) {
    super(message);
  }
}

export type ChargeLine = {
  variantId: string | null;
  productName: string;
  variantLabel: string;
  sku: string;
  unitPaise: number;
  qty: number;
  gstRate: number;
};

export type Quote = QuoteResponse & {
  charges: ChargeLine[];
  couponId: string | null;
  weightKg: number;
};

type VariantRow = {
  id: string; sku: string; label: string; weight_g: number; price_paise: number; gst_rate: number; is_active: boolean;
  products: { name: string; type: "pack" | "tin"; shelf_life_days: number; is_active: boolean } | null;
};

type CouponRow = {
  id: string; code: string; discount_type: "percent" | "flat"; value: number; min_order_paise: number;
  max_discount_paise: number | null; starts_at: string | null; expires_at: string | null;
  usage_limit: number | null; used_count: number; is_active: boolean;
};

export async function buildQuote(input: QuoteInput): Promise<Quote> {
  const sb = getAdminClient();
  const ids = [...new Set(input.lines.flatMap((l) => (l.kind === "item" ? [l.variantId] : l.lines.map((x) => x.variantId))))];
  const { data, error } = await sb
    .from("variants")
    .select("id,sku,label,weight_g,price_paise,gst_rate,is_active,products!inner(name,type,shelf_life_days,is_active)")
    .in("id", ids);
  if (error) throw new CheckoutError("server", "Could not load prices. Try again.", 500);
  const byId = new Map((data as unknown as VariantRow[]).map((v) => [v.id, v]));
  const usable = (id: string): VariantRow => {
    const v = byId.get(id);
    if (!v || !v.is_active || !v.products?.is_active) throw new CheckoutError("unavailable", "An item in your cart is no longer available.");
    return v;
  };

  const charges: ChargeLine[] = [];
  let weightG = 0;
  let minShelf = Number.POSITIVE_INFINITY;

  for (const l of input.lines) {
    if (l.kind === "item") {
      const v = usable(l.variantId);
      charges.push({ variantId: v.id, productName: v.products!.name, variantLabel: v.label, sku: v.sku, unitPaise: v.price_paise, qty: l.qty, gstRate: Number(v.gst_rate) });
      weightG += v.weight_g * l.qty;
      minShelf = Math.min(minShelf, v.products!.shelf_life_days);
      continue;
    }
    const size = BOX_SIZES.find((s) => s.grams === l.grams);
    const packs = l.lines.reduce((n, x) => n + x.qty, 0);
    if (!size || packs !== size.packs) throw new CheckoutError("box", "A gift box is not full.");
    for (const x of l.lines) {
      const v = usable(x.variantId);
      if (v.weight_g !== BOX_PACK_G || v.products!.type !== "pack") throw new CheckoutError("box", "A gift box has an invalid item.");
      charges.push({ variantId: v.id, productName: v.products!.name, variantLabel: `${v.label} (gift box)`, sku: v.sku, unitPaise: v.price_paise, qty: x.qty * l.qty, gstRate: Number(v.gst_rate) });
      weightG += v.weight_g * x.qty * l.qty;
      minShelf = Math.min(minShelf, v.products!.shelf_life_days);
    }
    charges.push({ variantId: null, productName: "Gift box fee", variantLabel: size.label, sku: "BOX-FEE", unitPaise: BOX_FEE_PAISE, qty: l.qty, gstRate: BOX_FEE_GST_RATE });
    weightG += 300 * l.qty;
  }

  const weightKg = Math.max(0.5, weightG / 1000);
  const subtotal = charges.reduce((s, c) => s + c.unitPaise * c.qty, 0);

  // Coupon
  let discount = 0;
  let couponId: string | null = null;
  let couponCode: string | null = null;
  let couponError: string | null = null;
  if (input.coupon) {
    const code = input.coupon.replace(/[_%]/g, (m) => `\\${m}`);
    const { data: c } = await sb.from("coupons").select("*").ilike("code", code).maybeSingle();
    const cp = c as CouponRow | null;
    const now = Date.now();
    if (!cp || !cp.is_active) couponError = "That code is not valid.";
    else if (cp.starts_at && new Date(cp.starts_at).getTime() > now) couponError = "That code is not active yet.";
    else if (cp.expires_at && new Date(cp.expires_at).getTime() < now) couponError = "That code has expired.";
    else if (cp.usage_limit != null && cp.used_count >= cp.usage_limit) couponError = "That code has been fully used.";
    else if (subtotal < cp.min_order_paise) couponError = `Add more to use this code (minimum order ${cp.min_order_paise / 100} rupees).`;
    else {
      discount = cp.discount_type === "percent" ? Math.floor((subtotal * cp.value) / 100) : cp.value;
      if (cp.max_discount_paise != null) discount = Math.min(discount, cp.max_discount_paise);
      discount = Math.min(discount, subtotal);
      couponId = cp.id;
      couponCode = cp.code;
    }
  }

  // Tax is the GST already inside the price, computed on the discounted amount of each line.
  let taxPaise = 0;
  let allocated = 0;
  charges.forEach((c, i) => {
    const lt = c.unitPaise * c.qty;
    const share = i === charges.length - 1 ? discount - allocated : Math.floor((discount * lt) / subtotal);
    allocated += share;
    taxPaise += Math.round(((lt - share) * c.gstRate) / (100 + c.gstRate));
  });

  // Delivery
  let transitDays: number | null = null;
  let codAvailable = true;
  let blocked: string | null = null;
  if (input.pincode) {
    const d = await checkDelivery(input.pincode, weightKg);
    transitDays = d.transitDays;
    codAvailable = d.codAvailable;
    if (!d.serviceable) blocked = "We do not deliver to this pincode yet.";
    else if (d.transitDays != null && d.transitDays > minShelf) {
      blocked = `Delivery takes about ${d.transitDays} days but something in your cart keeps only ${minShelf} days. Remove it or try another pincode.`;
    }
  }

  const afterDiscount = subtotal - discount;
  const ship = await getShippingSettings();
  const baseShipping = afterDiscount >= ship.freeMinPaise ? 0 : ship.flatPaise;
  const codFee = input.method === "cod" ? ship.codFeePaise : 0;
  const total = afterDiscount + baseShipping + codFee;

  if (!blocked && input.method === "cod") {
    if (!codAvailable) blocked = "Cash on delivery is not available for this pincode.";
    else if (total > COD_MAX_PAISE) blocked = `Cash on delivery is available up to ${COD_MAX_PAISE / 100} rupees. Pay online instead.`;
  }

  return {
    lines: input.lines.map((l, idx) => {
      if (l.kind === "item") {
        const c = charges.find((x) => x.variantId === l.variantId)!;
        return { name: c.productName, label: c.variantLabel, qty: l.qty, totalPaise: c.unitPaise * l.qty };
      }
      const sum = l.lines.reduce((s, x) => s + (byId.get(x.variantId)!.price_paise * x.qty), 0) + BOX_FEE_PAISE;
      return { name: `Gift box ${idx + 1}`, label: `${l.grams} g`, qty: l.qty, totalPaise: sum * l.qty };
    }),
    subtotalPaise: subtotal,
    discountPaise: discount,
    shippingPaise: baseShipping + codFee,
    codFeePaise: codFee,
    taxPaise,
    totalPaise: total,
    couponCode,
    couponError,
    transitDays,
    codAvailable,
    blocked,
    charges,
    couponId,
    weightKg,
  };
}
