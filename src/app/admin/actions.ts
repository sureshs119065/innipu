"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getAdminClient } from "@/lib/supabase/admin";
import { finalizeOrder } from "@/lib/checkout/orders";
import { syncShipment } from "@/lib/account/tracking";
import { batchSchema, couponSchema, productSchema, trackingSchema, variantSchema } from "@/lib/validators/admin";

/** Every action re-checks the admin role on the server before using the service-role client. */
async function db() {
  await requireAdmin();
  return getAdminClient();
}
const form = (fd: FormData) => Object.fromEntries(fd);
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "");
const back = (path: string, kind: "ok" | "error", msg: string): never => {
  revalidatePath(path);
  redirect(`${path}?${kind}=${encodeURIComponent(msg)}`);
};
const issue = (e: { issues: { message: string; path: (string | number)[] }[] }) =>
  e.issues.map((i) => (i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message))[0] ?? "Invalid input";
const refreshShop = (slug?: string) => {
  revalidateTag("catalog");
  revalidatePath("/");
  revalidatePath("/shop");
  if (slug) revalidatePath(`/shop/${slug}`);
};

// ---------- products ----------
export async function saveProduct(fd: FormData) {
  const sb = await db();
  const p = productSchema.safeParse(form(fd));
  const path = p.success && p.data.id ? `/admin/products/${p.data.id}` : "/admin/products";
  if (!p.success) return back(path, "error", issue(p.error));
  const { id, ...row } = p.data;
  const res = id
    ? await sb.from("products").update(row).eq("id", id).select("id").single()
    : await sb.from("products").insert(row).select("id").single();
  if (res.error) return back(path, "error", res.error.code === "23505" ? "That slug is taken" : "Could not save the product");
  refreshShop(row.slug);
  return back(`/admin/products/${res.data.id}`, "ok", id ? "Product saved" : "Product created. Add a variant next.");
}

export async function toggleProduct(fd: FormData) {
  const sb = await db();
  const { data } = await sb.from("products").update({ is_active: str(fd, "active") === "1" }).eq("id", str(fd, "id")).select("slug").single();
  refreshShop(data?.slug);
  return back("/admin/products", "ok", "Updated");
}

/** Deletes a product with its sizes and stock. Refused while any of its stock is reserved by an open order. */
export async function deleteProduct(fd: FormData) {
  const sb = await db();
  const id = str(fd, "id");
  const path = `/admin/products/${id}`;
  if (str(fd, "confirm") !== "on") return back(path, "error", "Tick the box to confirm the delete");
  const { data: p } = await sb.from("products").select("slug,variants(id,batches(qty_reserved))").eq("id", id).maybeSingle();
  if (!p) return back("/admin/products", "error", "Product not found");
  const reserved = (p.variants as { batches: { qty_reserved: number }[] }[]).some((v) => v.batches.some((b) => b.qty_reserved > 0));
  if (reserved) return back(path, "error", "This product has stock reserved for open orders. Hide it instead, or finish those orders first.");
  const { error } = await sb.from("products").delete().eq("id", id);
  if (error) return back(path, "error", "Could not delete the product");
  refreshShop(p.slug);
  return back("/admin/products", "ok", "Product deleted");
}

export async function saveVariant(fd: FormData) {
  const sb = await db();
  const p = variantSchema.safeParse(form(fd));
  const path = `/admin/products/${str(fd, "product_id")}`;
  if (!p.success) return back(path, "error", issue(p.error));
  const { id, price, mrp, ...rest } = p.data;
  const row = { ...rest, price_paise: price, mrp_paise: mrp };
  const { error } = id ? await sb.from("variants").update(row).eq("id", id) : await sb.from("variants").insert(row);
  if (error) return back(path, "error", error.code === "23505" ? "That SKU is taken" : "Could not save the variant");
  const { data: prod } = await sb.from("products").select("slug").eq("id", rest.product_id).single();
  refreshShop(prod?.slug);
  return back(path, "ok", "Variant saved");
}

// ---------- stock and batches ----------
export async function addBatch(fd: FormData) {
  const sb = await db();
  const p = batchSchema.safeParse(form(fd));
  if (!p.success) {
    const ret = str(fd, "return_to");
    return back(/^\/admin\/products\/[0-9a-f-]{36}$/i.test(ret) ? ret : "/admin/stock", "error", issue(p.error));
  }
  const { qty, ...row } = p.data;
  const ret = str(fd, "return_to");
  const to = /^\/admin\/products\/[0-9a-f-]{36}$/i.test(ret) ? ret : "/admin/stock";
  const { error } = await sb.from("batches").insert({ ...row, qty_on_hand: qty });
  if (error) return back(to, "error", error.code === "23505" ? "Batch code already used for this variant" : "Could not add the batch");
  refreshShop();
  return back(to, "ok", `Added ${qty} to stock`);
}

export async function setBatchQty(fd: FormData) {
  const sb = await db();
  const qty = Number(str(fd, "qty"));
  if (!Number.isInteger(qty) || qty < 0 || qty > 100000) return back("/admin/stock", "error", "Enter a whole number");
  const { error } = await sb.from("batches").update({ qty_on_hand: qty }).eq("id", str(fd, "id"));
  if (error) return back("/admin/stock", "error", "Quantity cannot go below what is reserved");
  refreshShop();
  return back("/admin/stock", "ok", "Stock updated");
}

export async function deleteBatch(fd: FormData) {
  const sb = await db();
  const { error, count } = await sb.from("batches").delete({ count: "exact" }).eq("id", str(fd, "id")).eq("qty_reserved", 0);
  if (error || !count) return back("/admin/stock", "error", "Batches with reserved stock cannot be deleted");
  refreshShop();
  return back("/admin/stock", "ok", "Batch deleted");
}

// ---------- orders ----------
const NEXT: Record<string, string[]> = { shipped: ["paid", "processing"], delivered: ["paid", "processing", "shipped"] };

export async function setOrderStatus(fd: FormData) {
  const sb = await db();
  const id = str(fd, "id");
  const to = str(fd, "to");
  const path = `/admin/orders/${id}`;
  if (!NEXT[to]) return back(path, "error", "Not allowed");
  const { data, error } = await sb.from("orders").update({ status: to }).eq("id", id).in("status", NEXT[to]).select("id");
  if (error || !data?.length) return back(path, "error", "This order cannot move to that status");
  const now = new Date().toISOString();
  await sb.from("shipments").update(to === "delivered" ? { status: "delivered", delivered_at: now } : { status: "in_transit", shipped_at: now }).eq("order_id", id).not("status", "in", "(delivered,returned,cancelled)");
  if (to === "delivered") await sb.from("payments").update({ status: "captured" }).eq("order_id", id).eq("method", "cod").eq("status", "created");
  return back(path, "ok", `Marked ${to}`);
}

export async function cancelOrder(fd: FormData) {
  const sb = await db();
  const id = str(fd, "id");
  const { data } = await sb.rpc("cancel_order", { p_order: id });
  const msg: Record<string, string> = { released: "Cancelled and stock released", cancelled: "Cancelled, stock returned. Refund if paid online.", not_allowed: "Shipped orders cannot be cancelled here" };
  return back(`/admin/orders/${id}`, data === "released" || data === "cancelled" ? "ok" : "error", msg[data as string] ?? "Could not cancel");
}

export async function markRefunded(fd: FormData) {
  const sb = await db();
  const id = str(fd, "id");
  const { data } = await sb.from("orders").update({ status: "refunded" }).eq("id", id).eq("status", "cancelled").select("id");
  if (!data?.length) return back(`/admin/orders/${id}`, "error", "Only cancelled orders can be marked refunded");
  await sb.from("payments").update({ status: "refunded", needs_refund: false }).eq("order_id", id).eq("status", "captured");
  return back(`/admin/orders/${id}`, "ok", "Marked refunded");
}

export async function retryShipment(fd: FormData) {
  await db();
  const id = str(fd, "id");
  await finalizeOrder(id);
  return back(`/admin/orders/${id}`, "ok", "Shiprocket push attempted. Check the shipment box.");
}

export async function refreshTracking(fd: FormData) {
  await db();
  const id = str(fd, "id");
  await syncShipment(id, true);
  return back(`/admin/orders/${id}`, "ok", "Tracking refreshed");
}

export async function saveTracking(fd: FormData) {
  const sb = await db();
  const p = trackingSchema.safeParse(form(fd));
  const id = str(fd, "id");
  if (!p.success) return back(`/admin/orders/${id}`, "error", issue(p.error));
  const { id: orderId, ...row } = p.data;
  const { data: s } = await sb.from("shipments").select("id").eq("order_id", orderId).limit(1).maybeSingle();
  const { error } = s
    ? await sb.from("shipments").update(row).eq("id", s.id)
    : await sb.from("shipments").insert({ ...row, order_id: orderId, provider: "manual" });
  return back(`/admin/orders/${orderId}`, error ? "error" : "ok", error ? "Could not save tracking" : "Tracking saved");
}

// ---------- coupons ----------
export async function saveCoupon(fd: FormData) {
  const sb = await db();
  const p = couponSchema.safeParse(form(fd));
  if (!p.success) return back("/admin/coupons", "error", issue(p.error));
  const c = p.data;
  const { error } = await sb.from("coupons").insert({
    code: c.code, description: c.description, discount_type: c.discount_type,
    value: c.discount_type === "flat" ? Math.round(c.value * 100) : Math.round(c.value),
    min_order_paise: c.min_order, max_discount_paise: c.max_discount, expires_at: c.expires_at, usage_limit: c.usage_limit,
  });
  if (error) return back("/admin/coupons", "error", error.code === "23505" ? "That code exists" : "Could not create the coupon");
  return back("/admin/coupons", "ok", `Coupon ${c.code} created`);
}

export async function toggleCoupon(fd: FormData) {
  const sb = await db();
  await sb.from("coupons").update({ is_active: str(fd, "active") === "1" }).eq("id", str(fd, "id"));
  return back("/admin/coupons", "ok", "Updated");
}

// ---------- reviews ----------
export async function moderateReview(fd: FormData) {
  const sb = await db();
  const id = str(fd, "id");
  const op = str(fd, "op");
  const res =
    op === "delete"
      ? await sb.from("reviews").delete().eq("id", id).select("product_id,products(slug)")
      : await sb.from("reviews").update({ is_approved: op === "approve" }).eq("id", id).select("product_id,products(slug)");
  const slug = (res.data?.[0]?.products as unknown as { slug: string } | null)?.slug;
  refreshShop(slug);
  return back("/admin/reviews", res.error ? "error" : "ok", res.error ? "Could not update" : "Review updated");
}
