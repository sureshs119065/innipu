import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildQuote } from "@/lib/checkout/pricing";
import { checkDelivery } from "@/lib/checkout/delivery";
import type { QuoteInput } from "@/lib/validators/checkout";

const db = vi.hoisted(() => ({
  variants: [] as Record<string, unknown>[],
  coupon: null as Record<string, unknown> | null,
  error: null as { message: string } | null,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getAdminClient: () => ({
    from: (table: string) => ({
      select: () =>
        table === "variants"
          ? { in: async () => ({ data: db.variants, error: db.error }) }
          : { ilike: () => ({ maybeSingle: async () => ({ data: db.coupon }) }) },
    }),
  }),
}));
vi.mock("@/lib/checkout/delivery", () => ({ checkDelivery: vi.fn() }));

const variant = (id: string, price: number, over: Record<string, unknown> = {}, product: Record<string, unknown> = {}) => ({
  id, sku: `SKU-${id}`, label: "250 g", weight_g: 250, price_paise: price, gst_rate: 5, is_active: true,
  products: { name: `Sweet ${id}`, type: "pack", shelf_life_days: 10, is_active: true, ...product },
  ...over,
});

const coupon = (over: Record<string, unknown> = {}) => ({
  id: "c1", code: "SAVE10", discount_type: "percent", value: 10, min_order_paise: 0,
  max_discount_paise: null, starts_at: null, expires_at: null, usage_limit: null, used_count: 0, is_active: true,
  ...over,
});

const item = (variantId: string, qty = 1) => ({ kind: "item" as const, variantId, qty });
const input = (over: Partial<QuoteInput> = {}): QuoteInput => ({ lines: [item("a")], method: "upi", ...over });
const delivery = (over: Partial<Awaited<ReturnType<typeof checkDelivery>>> = {}) =>
  vi.mocked(checkDelivery).mockResolvedValue({ serviceable: true, transitDays: 2, codAvailable: true, ...over });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T00:00:00Z"));
  db.variants = [variant("a", 20000), variant("b", 30000)];
  db.coupon = null;
  db.error = null;
  delivery();
});
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("totals and shipping", () => {
  it("adds flat shipping and extracts GST from the price", async () => {
    const q = await buildQuote(input({ lines: [item("a", 2)] }));
    expect(q).toMatchObject({ subtotalPaise: 40000, shippingPaise: 8000, codFeePaise: 0, totalPaise: 48000, taxPaise: 1905 });
  });

  it.each([
    [99899, 8000],
    [99900, 0],
  ])("subtotal %i paise has shipping %i", async (price, shipping) => {
    db.variants = [variant("a", price)];
    expect((await buildQuote(input())).shippingPaise).toBe(shipping);
  });

  it("decides free shipping after the discount", async () => {
    db.variants = [variant("a", 100000)];
    db.coupon = coupon();
    const q = await buildQuote(input({ coupon: "SAVE10" }));
    expect(q).toMatchObject({ discountPaise: 10000, shippingPaise: 8000, totalPaise: 98000 });
  });

  it("uses at least 0.5 kg for delivery", async () => {
    await buildQuote(input({ pincode: "641654" }));
    expect(checkDelivery).toHaveBeenCalledWith("641654", 0.5);
  });
});

describe("coupons", () => {
  const apply = (over: Record<string, unknown>) => {
    db.coupon = coupon(over);
    return buildQuote(input({ coupon: "SAVE10" }));
  };

  it.each([
    ["percent rounds down", { value: 3.333 }, 666],
    ["flat", { discount_type: "flat", value: 5000 }, 5000],
    ["capped by max discount", { value: 50, max_discount_paise: 3000 }, 3000],
    ["never above subtotal", { discount_type: "flat", value: 999999 }, 20000],
    ["minimum order exactly met", { min_order_paise: 20000 }, 2000],
  ])("%s", async (_name, over, discount) => {
    const q = await apply(over);
    expect(q).toMatchObject({ discountPaise: discount, couponError: null, couponId: "c1" });
  });

  it.each([
    ["inactive", { is_active: false }, /not valid/],
    ["not started", { starts_at: "2026-07-01T00:00:00Z" }, /not active yet/],
    ["expired", { expires_at: "2026-06-01T00:00:00Z" }, /expired/],
    ["used up", { usage_limit: 5, used_count: 5 }, /fully used/],
    ["below minimum", { min_order_paise: 20001 }, /minimum order/],
  ])("rejects %s", async (_name, over, message) => {
    const q = await apply(over);
    expect(q.couponError).toMatch(message);
    expect(q).toMatchObject({ discountPaise: 0, couponId: null, couponCode: null });
  });

  it("rejects an unknown code", async () => {
    expect((await buildQuote(input({ coupon: "NOPE" }))).couponError).toMatch(/not valid/);
  });

  it("computes tax on the discounted amount across lines", async () => {
    db.coupon = coupon({ discount_type: "flat", value: 10000 });
    const q = await buildQuote(input({ lines: [item("a"), item("b")], coupon: "SAVE10" }));
    // a: (20000 - 4000) * 5/105 = 762, b: (30000 - 6000) * 5/105 = 1143
    expect(q.taxPaise).toBe(1905);
  });
});

describe("gift box", () => {
  const box = (qtyA: number, qtyB: number, qty = 1) => ({
    kind: "box" as const, grams: 500 as const, qty,
    lines: [{ variantId: "a", qty: qtyA }, { variantId: "b", qty: qtyB }],
  });

  it("charges packs plus the box fee, per box", async () => {
    const q = await buildQuote(input({ lines: [box(1, 1, 2)] }));
    expect(q.subtotalPaise).toBe((20000 + 30000 + 4900) * 2);
    expect(q.lines[0].totalPaise).toBe(q.subtotalPaise);
    expect(q.charges.at(-1)).toMatchObject({ sku: "BOX-FEE", qty: 2, gstRate: 18 });
    expect(q.weightKg).toBe(1.6);
  });

  it("rejects a box that is not full", async () => {
    await expect(buildQuote(input({ lines: [box(1, 2)] }))).rejects.toMatchObject({ code: "box" });
  });

  it("rejects a non-pack item in a box", async () => {
    db.variants = [variant("a", 20000, {}, { type: "tin" }), variant("b", 30000)];
    await expect(buildQuote(input({ lines: [box(1, 1)] }))).rejects.toMatchObject({ code: "box" });
  });
});

describe("availability, delivery and COD", () => {
  it.each([
    ["missing", []],
    ["inactive variant", [variant("a", 20000, { is_active: false })]],
    ["inactive product", [variant("a", 20000, {}, { is_active: false })]],
  ])("rejects %s", async (_name, rows) => {
    db.variants = rows;
    await expect(buildQuote(input())).rejects.toMatchObject({ code: "unavailable" });
  });

  it("reports a database error", async () => {
    db.error = { message: "down" };
    await expect(buildQuote(input())).rejects.toMatchObject({ code: "server", status: 500 });
  });

  it.each([
    ["unserviceable pincode", { serviceable: false }, "upi" as const, /do not deliver/],
    ["transit longer than shelf life", { transitDays: 11 }, "upi" as const, /keeps only 10 days/],
    ["COD unavailable", { codAvailable: false }, "cod" as const, /not available for this pincode/],
  ])("blocks %s", async (_name, d, method, message) => {
    delivery(d);
    expect((await buildQuote(input({ pincode: "641654", method }))).blocked).toMatch(message);
  });

  it("adds the COD fee", async () => {
    const q = await buildQuote(input({ method: "cod" }));
    expect(q).toMatchObject({ codFeePaise: 4000, shippingPaise: 12000, totalPaise: 32000, blocked: null });
  });

  it.each([
    [296000, false],
    [296001, true],
  ])("COD limit: item price %i blocked=%s", async (price, blocked) => {
    db.variants = [variant("a", price)];
    expect((await buildQuote(input({ method: "cod" }))).blocked !== null).toBe(blocked);
  });
});
