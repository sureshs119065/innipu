import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, LogOut, MapPin, Shield } from "lucide-react";
import { ProfileForm } from "@/components/account/Forms";
import { signOut } from "@/app/account/actions";
import { requireUser } from "@/lib/auth";
import { getServerClient } from "@/lib/supabase/server";
import { formatINR } from "@/lib/format";
import { formatDate, ORDER_STATUS, statusTone } from "@/lib/order-status";

export const metadata: Metadata = { title: "Account | Mother Select", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireUser("/account");
  const sb = await getServerClient();
  const [{ data: profile }, { data: orders }] = await Promise.all([
    sb.from("profiles").select("full_name,phone,role").eq("id", user.id).maybeSingle(),
    sb.from("orders").select("order_number,status,total_paise,created_at").eq("user_id", user.id).neq("status", "pending").order("created_at", { ascending: false }).limit(20),
  ]);

  return (
    <div className="mx-auto max-w-screen-sm px-4 pb-12 pt-6">
      <h1 className="font-display text-4xl font-extrabold">Hi{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}</h1>
      <p className="mt-1 break-all text-base text-ink/80">{user.email}</p>

      <nav aria-label="Account" className="mt-5 grid gap-2">
        <Link href="/account/addresses" className="flex min-h-touch items-center gap-3 rounded-2xl bg-white shadow-sm ring-1 ring-ink/10 px-4 py-3 text-base font-semibold">
          <MapPin size={20} aria-hidden /> Saved addresses <ChevronRight size={20} aria-hidden className="ml-auto" />
        </Link>
        {profile?.role === "admin" && (
          <Link href="/admin" className="flex min-h-touch items-center gap-3 rounded-2xl bg-emerald-silk px-4 py-3 text-base font-semibold">
            <Shield size={20} aria-hidden /> Admin <ChevronRight size={20} aria-hidden className="ml-auto" />
          </Link>
        )}
      </nav>

      <section className="mt-8" aria-labelledby="orders-h">
        <h2 id="orders-h" className="font-display text-2xl font-bold">Your orders</h2>
        {!orders?.length ? (
          <p className="mt-3 text-base text-ink/80">No orders yet. <Link href="/shop" className="font-semibold text-silk-700 underline">Find your first sweet</Link>.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {orders.map((o) => (
              <li key={o.order_number}>
                <Link href={`/account/orders/${o.order_number}`} className="flex min-h-touch items-center gap-3 rounded-2xl bg-white shadow-sm ring-1 ring-ink/10 px-4 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{o.order_number}</span>
                    <span className="block text-sm text-ink/70">{formatDate(o.created_at)} · {formatINR(o.total_paise)}</span>
                  </span>
                  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${statusTone(o.status)}`}>{ORDER_STATUS[o.status] ?? o.status}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8 rounded-card bg-white shadow-sm ring-1 ring-ink/10 p-5" aria-labelledby="profile-h">
        <h2 id="profile-h" className="mb-3 font-display text-2xl font-bold">Profile</h2>
        <ProfileForm name={profile?.full_name ?? null} phone={profile?.phone ?? null} />
      </section>

      <form action={signOut} className="mt-6">
        <button className="chip gap-2"><LogOut size={18} aria-hidden /> Log out</button>
      </form>
    </div>
  );
}
