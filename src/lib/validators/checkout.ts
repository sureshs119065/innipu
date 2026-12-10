import { z } from "zod";
import { MAX_LINE_QTY } from "@/lib/shop/constants";
import { STATES } from "@/lib/checkout/constants";

const uuid = z.string().uuid();
const pin = z.string().regex(/^[1-9][0-9]{5}$/);

export const cartLineSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("item"), variantId: uuid, qty: z.number().int().min(1).max(MAX_LINE_QTY) }),
  z.object({
    kind: z.literal("box"),
    grams: z.union([z.literal(500), z.literal(1000), z.literal(1500)]),
    qty: z.number().int().min(1).max(MAX_LINE_QTY),
    lines: z.array(z.object({ variantId: uuid, qty: z.number().int().min(1).max(6) })).min(1).max(12),
  }),
]);

export type CartLineInput = z.infer<typeof cartLineSchema>;

export const methodSchema = z.enum(["upi", "card", "cod"]);

export const couponCodeSchema = z.string().trim().regex(/^[A-Za-z0-9_-]{3,32}$/);

export const quoteSchema = z.object({
  lines: z.array(cartLineSchema).min(1).max(30),
  pincode: pin.nullish(),
  coupon: couponCodeSchema.nullish(),
  method: methodSchema,
});

export const placeSchema = quoteSchema.extend({
  pincode: pin,
  name: z.string().trim().min(2).max(80),
  phone: z.string().regex(/^[6-9][0-9]{9}$/),
  email: z.string().trim().email().max(120).or(z.literal("")).optional(),
  line1: z.string().trim().min(3).max(120),
  line2: z.string().trim().max(120).optional(),
  town: z.string().trim().min(2).max(60),
  state: z.enum(STATES),
  giftMessage: z.string().trim().max(300).optional(),
});

export const verifySchema = z.object({
  token: uuid,
  razorpay_order_id: z.string().min(5).max(64),
  razorpay_payment_id: z.string().min(5).max(64),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/),
});

export type QuoteInput = z.infer<typeof quoteSchema>;
export type PlaceInput = z.infer<typeof placeSchema>;
