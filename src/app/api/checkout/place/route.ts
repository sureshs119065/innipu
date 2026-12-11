import { NextResponse } from "next/server";
import { readJson } from "@/lib/http";
import { allow } from "@/lib/rate-limit";
import { placeSchema } from "@/lib/validators/checkout";
import { buildQuote, CheckoutError } from "@/lib/checkout/pricing";
import { placeOrder } from "@/lib/checkout/orders";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await allow(req, "place", 8, 600))) {
    return NextResponse.json({ error: "Too many attempts. Try again in a few minutes." }, { status: 429 });
  }
  const parsed = placeSchema.safeParse(await readJson(req));
  if (!parsed.success) return NextResponse.json({ error: "Please check your details and try again." }, { status: 400 });
  if (parsed.data.coupon && !(await allow(req, "coupon", 15, 600))) {
    return NextResponse.json({ error: "Too many coupon attempts. Try again in a few minutes." }, { status: 429 });
  }
  try {
    const quote = await buildQuote(parsed.data);
    if (quote.blocked) return NextResponse.json({ error: quote.blocked, code: "blocked" }, { status: 422 });
    if (parsed.data.coupon && quote.couponError) return NextResponse.json({ error: quote.couponError, code: "coupon" }, { status: 422 });
    const user = await getSessionUser().catch(() => null);
    const placed = await placeOrder(parsed.data, quote, user?.id ?? null);
    return NextResponse.json(placed);
  } catch (e) {
    if (e instanceof CheckoutError) return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
