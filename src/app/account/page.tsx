import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, LogOut, MapPin, Shield } from "lucide-react";
import { ProfileForm } from "@/components/account/Forms";
import { signOut } from "@/app/account/actions";
import { requireUser } from "@/lib/auth";
import { getServerClient } from "@/lib/supabase/server";
import { formatINR } from "@/lib/format";
import { formatDate, ORDER_STATUS, SHIP_STATUS, statusTone } from "@/lib/order-status";

export const metadata: Metadata = { title: "Account | Mother Select", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireUser("/account");
  const sb = await getServerClient();
  const [{ data: profile }, { data: orders }] = await Promise.all([
    sb.from("profiles").select("full_name,phone,role").eq("id", user.id).maybeSingle(),
    sb.from("orders").select("order_number,status,total_paise,created_at,updated_at,shipments(status,courier_name,awb_code,tracking_url,estimated_delivery)").eq("user_id", user.id).neq("status", "pending").order("created_at", { ascending: false }).limit(20),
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

      {(() => {
        type Sh = { status: string; courier_name: string | null; awb_code: string | null; tracking_url: string | null; estimated_delivery: string | null };
        const rows = (orders ?? []) as unknown as { order_number: string; status: string; created_at: string; updated_at: string | null; shipments: Sh[] }[];
        const STEPS = ["paid", "processing", "shipped", "delivered"];
        const active = rows.filter((o) => !["delivered", "cancelled", "refunded"].includes(o.status));
        const updates = [...rows].sort((a, b) => Date.parse(b.updated_at ?? b.created_at) - Date.parse(a.updated_at ?? a.created_at)).slice(0, 5);
        return (
          <>
            {active.length > 0 && (
              <section className="mt-8" aria-labelledby="track-h">
                <h2 id="track-h" className="font-display text-2xl font-bold">Track your order</h2>
                <ul className="mt-3 space-y-2">
                  {active.map((o) => {
                    const sh = o.shipments?.[0];
                    const at = Math.max(0, STEPS.indexOf(o.status));
                    return (
                      <li key={o.order_number} className="rounded-2xl bg-white shadow-sm ring-1 ring-ink/10 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <Link href={`/account/orders/${o.order_number}`} className="font-semibold underline">{o.order_number}</Link>
                          <span className="text-sm text-ink/70">{sh ? SHIP_STATUS[sh.status] ?? sh.status : ORDER_STATUS[o.status] ?? o.status}</span>
                        </div>
                        <div className="mt-3 flex gap-1" aria-hidden>
                          {STEPS.map((_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i <= at ? "bg-emerald-silk" : "bg-ink/10"}`} />)}
                        </div>
                        <div className="mt-1 flex justify-between text-xs text-ink/70" aria-hidden><span>Paid</span><span>Packed</span><span>Shipped</span><span>Delivered</span></div>
                        {sh?.courier_name && <p className="mt-2 text-sm text-ink/80">{sh.courier_name}{sh.awb_code ? ` · AWB ${sh.awb_code}` : ""}{sh.estimated_delivery ? ` · arrives by ${formatDate(sh.estimated_delivery)}` : ""}</p>}
                        {sh?.tracking_url && <a href={sh.tracking_url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm font-semibold text-silk-700 underline">Courier tracking</a>}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
            {updates.length > 0 && (
              <section className="mt-8" aria-labelledby="notif-h">
                <h2 id="notif-h" className="font-display text-2xl font-bold">Notifications</h2>
                <ul className="mt-3 divide-y divide-ink/10 rounded-2xl bg-white shadow-sm ring-1 ring-ink/10">
                  {updates.map((o) => (
                    <li key={o.order_number}>
                      <Link href={`/account/orders/${o.order_number}`} className="flex items-center gap-3 px-4 py-3">
                        <span className="min-w-0 flex-1 text-sm"><b>{o.order_number}</b> is now {(ORDER_STATUS[o.status] ?? o.status).toLowerCase()}</span>
                        <span className="text-xs text-ink/60">{formatDate(o.updated_at ?? o.created_at, true)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        );
      })()}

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
