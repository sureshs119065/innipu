import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminClient } from "@/lib/supabase/admin";
import { allowAction, allowKey } from "@/lib/rate-limit";

export const metadata: Metadata = { title: "Track your order | Mother Select", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

async function find(fd: FormData) {
  "use server";
  const number = String(fd.get("order") ?? "").trim().toUpperCase();
  const phone = String(fd.get("phone") ?? "").replace(/\D/g, "").slice(-10);
  if (!/^MS-[0-9]{4,9}$/.test(number) || !/^[6-9][0-9]{9}$/.test(phone)) redirect("/track?error=format");
  // Per visitor and per phone number, so one phone cannot be guessed against from many addresses.
  if (!(await allowAction("track", 10, 600)) || !(await allowKey("track-phone", phone, 10, 3600))) redirect("/track?error=slow");
  const { data } = await getAdminClient()
    .from("orders")
    .select("order_number,access_token")
    .eq("order_number", number)
    .eq("contact_phone", phone)
    .maybeSingle();
  if (!data) redirect("/track?error=notfound");
  redirect(`/order/${data.order_number}?t=${data.access_token}`);
}

const MSG: Record<string, string> = {
  format: "Enter your order number (like MS-10001) and the 10-digit phone number used for the order.",
  slow: "Too many tries. Please wait a few minutes.",
  notfound: "We could not find an order with that number and phone. Check both and try again.",
};

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-screen-sm px-4 pb-10 pt-6">
      <h1 className="font-display text-4xl font-extrabold">Track your order</h1>
      <p className="mt-2 text-base text-ink/80">Use the order number from your confirmation and the phone number you ordered with.</p>
      {error && MSG[error] && <p role="alert" className="mt-4 rounded-card bg-white p-4 text-base text-red-700 ring-1 ring-red-200">{MSG[error]}</p>}
      <form action={find} className="mt-6 space-y-4">
        <label className="block text-base font-semibold">
          Order number
          <input name="order" required placeholder="MS-10001" autoComplete="off" className="mt-1 block min-h-touch w-full rounded-card border border-ink/20 bg-white px-4 text-lg" />
        </label>
        <label className="block text-base font-semibold">
          Phone number
          <input name="phone" required inputMode="numeric" autoComplete="tel" placeholder="10-digit mobile number" className="mt-1 block min-h-touch w-full rounded-card border border-ink/20 bg-white px-4 text-lg" />
        </label>
        <button type="submit" className="pill-btn bg-flavor-mysore text-ink">Track order</button>
      </form>
    </div>
  );
}
