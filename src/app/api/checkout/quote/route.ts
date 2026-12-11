import { NextResponse } from "next/server";
import { readJson } from "@/lib/http";
import { allow } from "@/lib/rate-limit";
import { quoteSchema } from "@/lib/validators/checkout";
import { buildQuote, CheckoutError } from "@/lib/checkout/pricing";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await allow(req, "quote", 40, 60))) {
    return NextResponse.json({ error: "Too many requests. Wait a moment." }, { status: 429 });
  }
  const parsed = quoteSchema.safeParse(await readJson(req));
  if (!parsed.success) return NextResponse.json({ error: "Invalid cart." }, { status: 400 });
  if (parsed.data.coupon && !(await allow(req, "coupon", 15, 600))) {
    return NextResponse.json({ error: "Too many coupon attempts. Try again in a few minutes." }, { status: 429 });
  }
  try {
    const { charges: _c, couponId: _i, weightKg: _w, ...quote } = await buildQuote(parsed.data);
    return NextResponse.json(quote);
  } catch (e) {
    if (e instanceof CheckoutError) return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
