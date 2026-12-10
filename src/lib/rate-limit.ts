import { headers } from "next/headers";
import { getAdminClient } from "@/lib/supabase/admin";

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

/** Shared across all serverless instances: Upstash Redis when configured, else the Supabase rate_limit_hit RPC. */
async function hit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    const k = `rl:${key}`;
    const res = await fetch(`${url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify([["INCR", k], ["EXPIRE", k, String(windowSeconds), "NX"]]),
      cache: "no-store",
    });
    if (!res.ok) throw new Error("upstash");
    const out = (await res.json()) as { result?: number }[];
    return Number(out[0]?.result ?? 0) <= max;
  }
  const { data, error } = await getAdminClient().rpc("rate_limit_hit", { p_key: key, p_max: max, p_window_seconds: windowSeconds });
  if (error) throw error;
  return data === true;
}

/** Returns true when the request is allowed. Fails open if the limiter itself errors. */
export async function allow(req: Request, bucket: string, max: number, windowSeconds: number, subject?: string): Promise<boolean> {
  try {
    return await hit(`${bucket}:${subject ? `${subject}:` : ""}${clientIp(req)}`, max, windowSeconds);
  } catch {
    return true;
  }
}

/** Same limiter keyed by an id only (for example a user id or email). */
export async function allowKey(bucket: string, id: string, max: number, windowSeconds: number): Promise<boolean> {
  try {
    return await hit(`${bucket}:${id}`, max, windowSeconds);
  } catch {
    return true;
  }
}

/** For Server Actions, which have no Request object. */
export async function allowAction(bucket: string, max: number, windowSeconds: number, subject?: string): Promise<boolean> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return allowKey(bucket, `${subject ? `${subject}:` : ""}${ip}`, max, windowSeconds);
}
