import { NextResponse } from "next/server";
import { getShippingSettings } from "@/lib/settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await getShippingSettings(), { headers: { "Cache-Control": "public, max-age=30" } });
}
