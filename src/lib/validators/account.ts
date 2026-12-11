import { z } from "zod";
import { STATES } from "@/lib/checkout/constants";

const opt = (max: number) => z.string().trim().max(max).optional().transform((v) => v || null);

export const profileSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your name").max(80),
  phone: z.string().trim().regex(/^[6-9][0-9]{9}$/, "Enter a 10-digit mobile number").or(z.literal("")).transform((v) => v || null),
});

export const addressSchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")).transform((v) => v || undefined),
  label: opt(30),
  full_name: z.string().trim().min(2, "Enter a name").max(80),
  phone: z.string().trim().regex(/^[6-9][0-9]{9}$/, "Enter a 10-digit mobile number"),
  line1: z.string().trim().min(3, "Enter the address").max(120),
  line2: opt(120),
  town: z.string().trim().min(2, "Enter the town").max(60),
  state: z.enum(STATES, { message: "Choose a state" }),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/, "Enter a 6-digit pincode"),
  is_default: z.literal("on").optional().transform(Boolean),
});

export const reviewSchema = z.object({
  productId: z.string().uuid(),
  rating: z.coerce.number().int().min(1, "Pick a rating").max(5),
  title: opt(120),
  body: opt(2000),
});

export type FormState = { error?: string; ok?: string } | null;

/**
 * Only same-site relative paths. The value is parsed the way a browser would, so tricks like "/<tab>/evil.com"
 * (browsers delete tabs and newlines, turning it into "//evil.com") end up on a different origin and are rejected.
 */
export function safeNext(next: string | null | undefined, fallback = "/"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  try {
    const base = "http://site.invalid";
    const u = new URL(next, base);
    if (u.origin !== base) return fallback;
    // After logging in, go home instead of the account page.
    if (u.pathname === "/account" && !u.search) return "/";
    return `${u.pathname}${u.search}${u.hash}`;
  } catch {
    return fallback;
  }
}
