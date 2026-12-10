import { getAdminClient } from "@/lib/supabase/admin";

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

/** Returns true when the request is allowed. Fails open if the limiter itself errors. */
export async function allow(req: Request, bucket: string, max: number, windowSeconds: number): Promise<boolean> {
  try {
    const { data, error } = await getAdminClient().rpc("rate_limit_hit", {
      p_key: `${bucket}:${clientIp(req)}`,
      p_max: max,
      p_window_seconds: windowSeconds,
    });
    if (error) return true;
    return data === true;
  } catch {
    return true;
  }
}
