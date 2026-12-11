import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/account/LoginForm";
import { getSessionUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/public";
import { safeNext } from "@/lib/validators/account";

export const metadata: Metadata = { title: "Log in | Mother Select", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (await getSessionUser()) redirect(next);

  return (
    <div className="mx-auto max-w-md px-4 pb-12 pt-8">
      <h1 className="font-display text-4xl font-extrabold">Log in</h1>
      <p className="mt-2 text-base text-ink/80">We&rsquo;ll email you a 6-digit code. No password needed.</p>
      {sp.error && <p role="alert" className="mt-4 rounded-2xl bg-flavor-halwa px-4 py-3 text-base text-ink">That link expired. Request a new code.</p>}
      {isSupabaseConfigured() ? (
        <LoginForm next={next} />
      ) : (
        <p className="mt-6 rounded-card bg-white shadow-sm ring-1 ring-ink/10 p-5 text-base">Login is not configured yet. Add the Supabase keys to .env.local.</p>
      )}
    </div>
  );
}
