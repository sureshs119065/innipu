import { NextResponse } from "next/server";
import { allow } from "@/lib/rate-limit";
import { pincodeSchema } from "@/lib/validators/shop";
import { getShelfLife } from "@/lib/shop/queries";
import { estimateTransitDays } from "@/lib/shop/delivery";

export async function GET(req: Request) {
  if (!(await allow(req, "pincode", 40, 60))) {
    return NextResponse.json({ ok: false, message: "Too many requests. Wait a moment." }, { status: 429 });
  }
  const u = new URL(req.url);
  const parsed = pincodeSchema.safeParse({ pin: u.searchParams.get("pin"), slug: u.searchParams.get("slug") });
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Enter a valid 6-digit pincode." }, { status: 400 });
  }
  const shelf = await getShelfLife(parsed.data.slug);
  if (shelf == null) return NextResponse.json({ ok: false, message: "Product not found." }, { status: 404 });
  const origin = process.env.SHIPROCKET_PICKUP_PINCODE || "641001";
  const days = estimateTransitDays(origin, parsed.data.pin);
  if (days > shelf) {
    return NextResponse.json({
      ok: false,
      days,
      message: `We can't send this fresh to ${parsed.data.pin}. Transit is about ${days} days and it keeps ${shelf} days.`,
    });
  }
  return NextResponse.json({
    ok: true,
    days,
    message: `Delivers in about ${days} days. This is an estimate; the final date is confirmed at checkout.`,
  });
}
