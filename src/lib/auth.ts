import { notFound, redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { getServerClient } from "@/lib/supabase/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/public";

export async function getSessionUser(): Promise<User | null> {
  if (!isSupabaseConfigured()) return null;
  const sb = await getServerClient();
  const { data } = await sb.auth.getUser();
  return data.user ?? null;
}

export async function requireUser(next = "/account"): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/** Role is read from the database with the service role, never from the client or JWT claims. */
export async function isAdmin(userId: string): Promise<boolean> {
  const { data } = await getAdminClient().from("profiles").select("role").eq("id", userId).maybeSingle();
  return data?.role === "admin";
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser("/admin");
  if (!(await isAdmin(user.id))) notFound();
  return user;
}
