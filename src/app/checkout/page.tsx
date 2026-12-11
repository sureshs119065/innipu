import type { Metadata } from "next";
import { CheckoutForm, type SavedAddress } from "@/components/checkout/CheckoutForm";
import { getSessionUser } from "@/lib/auth";
import { getServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Checkout | Mother Select",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  let saved: SavedAddress | null = null;
  const user = await getSessionUser();
  if (user) {
    const sb = await getServerClient();
    const { data } = await sb
      .from("addresses")
      .select("full_name,phone,line1,line2,town,state,pincode")
      .eq("user_id", user.id)
      .order("is_default", { ascending: false })
      .order("created_at")
      .limit(1)
      .maybeSingle();
    if (data) saved = { ...data, email: user.email ?? "" } as SavedAddress;
  }
  return <CheckoutForm saved={saved} />;
}
