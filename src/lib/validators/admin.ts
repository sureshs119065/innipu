import { z } from "zod";

const rupees = z.coerce.number().min(0).max(1_000_000).transform((r) => Math.round(r * 100));
const list = z.string().optional().transform((v) => (v ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean));
const opt = (max: number) => z.string().trim().max(max).optional().transform((v) => v || null);
const check = z.literal("on").optional().transform(Boolean);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const productSchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")).transform((v) => v || undefined),
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug: lowercase letters, numbers and dashes"),
  description: opt(2000),
  flavor: z.enum(["mysore-pak", "palkova", "halwa", "laddu", "petti", ""]).transform((v) => v || null),
  type: z.enum(["pack", "tin"]),
  town: opt(60),
  origin_shop: opt(100),
  ingredients: list,
  allergens: list,
  dietary: list,
  shelf_life_days: z.coerce.number().int().min(1).max(365),
  image_url: z.string().trim().url().or(z.literal("")).optional().transform((v) => v || null),
  gallery: z
    .string()
    .optional()
    .transform((v) => (v ?? "").split("\n").map((s) => s.trim()).filter(Boolean))
    .pipe(z.array(z.string().url().startsWith("https://")).max(7, "Up to 8 photos in total")),
  is_active: check,
});

export const variantSchema = z
  .object({
    id: z.string().uuid().optional().or(z.literal("")).transform((v) => v || undefined),
    product_id: z.string().uuid(),
    sku: z.string().trim().regex(/^[A-Za-z0-9_-]{2,40}$/, "SKU: letters, numbers, - and _"),
    label: z.string().trim().min(1).max(40),
    weight_g: z.coerce.number().int().min(1).max(20000),
    price: rupees,
    mrp: rupees,
    gst_rate: z.coerce.number().min(0).max(28),
    /** Optional. When filled in, available stock for this size is set to this number. */
    stock: z
      .string()
      .optional()
      .transform((v) => (v === undefined || v.trim() === "" ? null : Number(v)))
      .pipe(z.number().int("Stock must be a whole number").min(0).max(100000).nullable()),
    is_active: check,
  })
  .refine((v) => v.mrp >= v.price, { message: "MRP must be at least the price" });

export const batchSchema = z
  .object({
    variant_id: z.string().uuid(),
    batch_code: z.string().trim().regex(/^[A-Za-z0-9_-]{2,40}$/, "Batch code: letters, numbers, - and _"),
    made_on: date,
    expires_on: date,
    qty: z.coerce.number().int().min(0).max(100000),
  })
  .refine((b) => b.expires_on > b.made_on, { message: "Expiry must be after the making date" });

export const couponSchema = z
  .object({
    code: z.string().trim().regex(/^[A-Za-z0-9_-]{3,32}$/, "Code: 3 to 32 letters, numbers, - or _").transform((c) => c.toUpperCase()),
    description: opt(200),
    discount_type: z.enum(["percent", "flat"]),
    value: z.coerce.number().positive(),
    min_order: rupees,
    max_discount: z.string().optional().transform((v) => (v ? Math.round(Number(v) * 100) : null)),
    expires_at: z.string().optional().transform((v) => (v ? new Date(`${v}T23:59:59+05:30`).toISOString() : null)),
    usage_limit: z.string().optional().transform((v) => (v ? Math.max(1, Math.floor(Number(v))) : null)),
  })
  .refine((c) => c.discount_type === "flat" || c.value <= 100, { message: "Percent must be 100 or less" });

export const trackingSchema = z.object({
  id: z.string().uuid(),
  awb_code: z.string().trim().regex(/^[A-Za-z0-9-]{4,40}$/, "Enter a valid AWB"),
  courier_name: opt(60),
  tracking_url: z.string().trim().url().or(z.literal("")).optional().transform((v) => v || null),
});
