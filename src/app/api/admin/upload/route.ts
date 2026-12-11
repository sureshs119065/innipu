import { NextResponse } from "next/server";
import { getSessionUser, isAdmin } from "@/lib/auth";
import { getAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/public";

export const runtime = "nodejs";

const MAX_BYTES = 4 * 1024 * 1024; // Vercel allows about 4.5 MB per request
const BUCKET = "product-images";

/** Detects the real image type from the first bytes instead of trusting the file name. */
function sniff(b: Buffer): { type: string; ext: string } | null {
  if (b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return { type: "image/webp", ext: "webp" };
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { type: "image/jpeg", ext: "jpg" };
  if (b.length > 8 && b[0] === 0x89 && b.toString("ascii", 1, 4) === "PNG") return { type: "image/png", ext: "png" };
  return null;
}

export async function POST(req: Request) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Storage is not configured." }, { status: 503 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  if (!(await isAdmin(user.id))) return NextResponse.json({ error: "Admins only." }, { status: 403 });

  const fd = await req.formData().catch(() => null);
  const file = fd?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file received." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Image is too large. Use one under 4 MB." }, { status: 413 });

  const buf = Buffer.from(await file.arrayBuffer());
  const kind = sniff(buf);
  if (!kind) return NextResponse.json({ error: "Only WebP, JPG or PNG images are allowed." }, { status: 415 });

  const sb = getAdminClient();
  const path = `products/${crypto.randomUUID()}.${kind.ext}`;
  const { error } = await sb.storage.from(BUCKET).upload(path, buf, { contentType: kind.type, cacheControl: "31536000", upsert: false });
  if (error) return NextResponse.json({ error: "Upload failed. Check that the product-images bucket exists." }, { status: 500 });

  const { data } = sb.storage.from(BUCKET).getPublicUrl(path);
  return NextResponse.json({ url: data.publicUrl });
}
