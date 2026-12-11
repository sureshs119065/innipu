import { NextResponse } from "next/server";
import { readJson } from "@/lib/http";
import { z } from "zod";
import { allow, allowKey } from "@/lib/rate-limit";
import { getServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/public";
import { safeNext } from "@/lib/validators/account";

export const runtime = "nodejs";

const bodySchema = z.object({ email: z.string().trim().toLowerCase().email().max(120), next: z.string().max(200).optional() });

export async function POST(req: Request) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Login is not configured." }, { status: 503 });
  const parsed = bodySchema.safeParse(await readJson(req));
  if (!parsed.success) return NextResponse.json({ error: "Check the email." }, { status: 400 });
  const { email } = parsed.data;
  if (!(await allow(req, "otp-ip", 8, 600)) || !(await allowKey("otp-email", email, 3, 600))) {
    return NextResponse.json({ error: "Too many requests. Wait a few minutes and try again." }, { status: 429 });
  }
  const next = safeNext(parsed.data.next);
  const sb = await getServerClient();
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, emailRedirectTo: `${new URL(req.url).origin}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error) return NextResponse.json({ error: error.status === 429 ? "Too many requests. Wait a minute and try again." : "Could not send the code. Check the email." }, { status: error.status === 429 ? 429 : 400 });
  return NextResponse.json({ ok: true });
}
