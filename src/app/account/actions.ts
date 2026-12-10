"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getServerClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { allowKey } from "@/lib/rate-limit";
import { addressSchema, profileSchema, reviewSchema, type FormState } from "@/lib/validators/account";

const firstError = (e: { issues: { message: string }[] }) => e.issues[0]?.message ?? "Please check the form.";

async function session() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/account");
  return { user, sb: await getServerClient() };
}

export async function signOut(): Promise<void> {
  const sb = await getServerClient();
  await sb.auth.signOut();
  redirect("/");
}

export async function saveProfile(_: FormState, fd: FormData): Promise<FormState> {
  const { user, sb } = await session();
  const p = profileSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: firstError(p.error) };
  const { error } = await sb.from("profiles").update(p.data).eq("id", user.id);
  if (error) return { error: "Could not save. Try again." };
  revalidatePath("/account");
  return { ok: "Saved" };
}

export async function saveAddress(_: FormState, fd: FormData): Promise<FormState> {
  const { user, sb } = await session();
  const p = addressSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: firstError(p.error) };
  const { id, ...row } = p.data;

  const { count } = await sb.from("addresses").select("id", { count: "exact", head: true }).eq("user_id", user.id);
  if (!id && (count ?? 0) >= 10) return { error: "You can save up to 10 addresses." };
  const makeDefault = row.is_default || (count ?? 0) === 0;
  if (makeDefault) await sb.from("addresses").update({ is_default: false }).eq("user_id", user.id).eq("is_default", true);

  const values = { ...row, is_default: makeDefault, user_id: user.id };
  const { error } = id
    ? await sb.from("addresses").update(values).eq("id", id).eq("user_id", user.id)
    : await sb.from("addresses").insert(values);
  if (error) return { error: "Could not save the address." };
  revalidatePath("/account/addresses");
  return { ok: id ? "Address updated" : "Address added" };
}

export async function deleteAddress(fd: FormData): Promise<void> {
  const { user, sb } = await session();
  const id = String(fd.get("id") ?? "");
  await sb.from("addresses").delete().eq("id", id).eq("user_id", user.id);
  revalidatePath("/account/addresses");
}

export async function makeDefaultAddress(fd: FormData): Promise<void> {
  const { user, sb } = await session();
  const id = String(fd.get("id") ?? "");
  await sb.from("addresses").update({ is_default: false }).eq("user_id", user.id).eq("is_default", true);
  await sb.from("addresses").update({ is_default: true }).eq("id", id).eq("user_id", user.id);
  revalidatePath("/account/addresses");
}

/** RLS only allows the insert when has_purchased() is true (a delivered order containing the product). */
export async function submitReview(_: FormState, fd: FormData): Promise<FormState> {
  const { user, sb } = await session();
  if (!(await allowKey("review", user.id, 5, 3600))) return { error: "Too many reviews. Try again later." };
  const p = reviewSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: firstError(p.error) };
  const { productId, ...r } = p.data;
  const { error } = await sb
    .from("reviews")
    .upsert({ product_id: productId, user_id: user.id, ...r, is_approved: false }, { onConflict: "product_id,user_id" });
  if (error) return { error: "Only buyers with a delivered order can review this sweet." };
  const { data: prod } = await sb.from("products").select("slug").eq("id", productId).maybeSingle();
  if (prod?.slug) revalidatePath(`/shop/${prod.slug}`);
  return { ok: "Thanks! Your review shows after a quick check." };
}
