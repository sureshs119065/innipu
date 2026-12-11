import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { AddressForm, type AddressRow } from "@/components/account/Forms";
import { deleteAddress, makeDefaultAddress } from "@/app/account/actions";
import { requireUser } from "@/lib/auth";
import { getServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Addresses | Mother Select", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AddressesPage() {
  const user = await requireUser("/account/addresses");
  const sb = await getServerClient();
  const { data } = await sb
    .from("addresses")
    .select("id,label,full_name,phone,line1,line2,town,state,pincode,is_default")
    .eq("user_id", user.id)
    .order("is_default", { ascending: false })
    .order("created_at");
  const list = (data ?? []) as AddressRow[];

  return (
    <div className="mx-auto max-w-screen-sm px-4 pb-12 pt-4">
      <Link href="/account" className="inline-flex min-h-touch items-center gap-1 text-base font-medium text-silk-700"><ChevronLeft size={20} aria-hidden /> Account</Link>
      <h1 className="font-display text-4xl font-extrabold">Addresses</h1>

      <ul className="mt-5 space-y-3">
        {list.map((a) => (
          <li key={a.id} className="rounded-card bg-white shadow-sm ring-1 ring-ink/10 p-5 text-base">
            <p className="font-semibold">
              {a.label || a.full_name}
              {a.is_default && <span className="ml-2 rounded-full bg-silk-400 px-2.5 py-0.5 text-sm text-ink">Default</span>}
            </p>
            <p className="mt-1 text-ink/80">{a.full_name}, {a.phone}</p>
            <p className="text-ink/80">{a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.town}, {a.state} {a.pincode}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {!a.is_default && (
                <form action={makeDefaultAddress}><input type="hidden" name="id" value={a.id} /><button className="chip">Make default</button></form>
              )}
              <form action={deleteAddress}><input type="hidden" name="id" value={a.id} /><button className="chip text-red-700">Delete</button></form>
            </div>
            <details className="mt-3">
              <summary className="flex min-h-touch cursor-pointer items-center font-semibold text-silk-700">Edit</summary>
              <div className="pt-2"><AddressForm address={a} /></div>
            </details>
          </li>
        ))}
      </ul>

      <section className="mt-6 rounded-card bg-white shadow-sm ring-1 ring-ink/10 p-5" aria-labelledby="new-h">
        <h2 id="new-h" className="mb-3 font-display text-2xl font-bold">Add an address</h2>
        <AddressForm />
      </section>
    </div>
  );
}
