"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getAdminClient } from "@/lib/supabase/admin";
import { finalizeOrder } from "@/lib/checkout/orders";
import { syncShipment } from "@/lib/account/tracking";
import { notifyShipmentUpdate } from "@/lib/notify";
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

const istDay = (ms: number) => new Date(ms).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
/** Only accept return paths that point at a product page or the stock page. */
const returnTo = (fd: FormData, fallback: string) => {
  const ret = str(fd, "return_to");
  return /^\/admin\/products\/[0-9a-f-]{36}$/i.test(ret) || ret === "/admin/stock" ? ret : fallback;
};

type Sb = Awaited<ReturnType<typeof db>>;

/**
 * Makes the sellable stock of one size equal to `target`.
 * Adding goes to the batch that expires last (or a new batch if none is left); removing takes from the batches that expire first.
 * Reserved units (held by open orders) are never touched, so the target cannot go below what is reserved.
 */
async function applyStock(sb: Sb, variantId: string, target: number): Promise<{ ok: true } | { ok: false; error: string }> {
  const today = istDay(Date.now());
  const { data, error } = await sb.from("batches").select("id,expires_on,qty_on_hand,qty_reserved").eq("variant_id", variantId);
  if (error) return { ok: false, error: "Could not read the current stock" };
  const live = (data ?? []).filter((b) => b.expires_on > today).sort((a, b) => a.expires_on.localeCompare(b.expires_on));
  const current = live.reduce((n, b) => n + b.qty_on_hand - b.qty_reserved, 0);
  let delta = target - current;
  if (delta === 0) return { ok: true };

  if (delta > 0) {
    const last = live[live.length - 1];
    if (last) {
      const { error: e } = await sb.from("batches").update({ qty_on_hand: last.qty_on_hand + delta }).eq("id", last.id);
      return e ? { ok: false, error: "Could not update the stock" } : { ok: true };
    }
    const { data: v } = await sb.from("variants").select("products(shelf_life_days)").eq("id", variantId).single();
    const shelf = (v as unknown as { products: { shelf_life_days: number } | null } | null)?.products?.shelf_life_days ?? 15;
    const stamp = new Date(Date.now() + 5.5 * 3600e3).toISOString();
    const code = `ADJ-${stamp.slice(0, 10).replace(/-/g, "")}-${stamp.slice(11, 19).replace(/:/g, "")}`;
    const { error: e } = await sb.from("batches").insert({
      variant_id: variantId,
      batch_code: code,
      made_on: today,
      expires_on: istDay(Date.now() + shelf * 86_400_000),
      qty_on_hand: delta,
    });
    return e ? { ok: false, error: "Could not add the stock" } : { ok: true };
  }

  delta = -delta;
  for (const b of live) {
    if (delta <= 0) break;
    const take = Math.min(b.qty_on_hand - b.qty_reserved, delta);
    if (take <= 0) continue;
    const { error: e } = await sb.from("batches").update({ qty_on_hand: b.qty_on_hand - take }).eq("id", b.id);
    if (e) return { ok: false, error: "Could not reduce the stock" };
    delta -= take;
  }
  return delta > 0 ? { ok: false, error: "Some of that stock is reserved for open orders, so it could not go any lower" } : { ok: true };
}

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
  const { id, price, mrp, stock, ...rest } = p.data;
  const row = { ...rest, price_paise: price, mrp_paise: mrp };
  const res = id
    ? await sb.from("variants").update(row).eq("id", id).select("id").single()
    : await sb.from("variants").insert(row).select("id").single();
  if (res.error) return back(path, "error", res.error.code === "23505" ? "That SKU is taken" : "Could not save the variant");
  const { data: prod } = await sb.from("products").select("slug").eq("id", rest.product_id).single();
  if (stock !== null) {
    const st = await applyStock(sb, res.data.id, stock);
    refreshShop(prod?.slug);
    if (!st.ok) return back(path, "error", `Size saved, but stock was not changed: ${st.error}`);
    return back(path, "ok", id ? "Size, price and stock saved" : "Size added");
  }
  refreshShop(prod?.slug);
  return back(path, "ok", id ? "Size and price saved" : "Size added. Now add its stock.");
}

/** Sets the sellable stock of one size to an exact number. */
export async function setVariantStock(fd: FormData) {
  const sb = await db();
  const to = returnTo(fd, "/admin/stock");
  const qty = Number(str(fd, "qty"));
  if (!Number.isInteger(qty) || qty < 0 || qty > 100000) return back(to, "error", "Enter a whole number, 0 or more");
  const res = await applyStock(sb, str(fd, "variant_id"), qty);
  if (!res.ok) return back(to, "error", res.error);
  refreshShop();
  return back(to, "ok", `Stock set to ${qty}`);
}

// ---------- stock and batches ----------
export async function addBatch(fd: FormData) {
  const sb = await db();
  const p = batchSchema.safeParse(form(fd));
  const to = returnTo(fd, "/admin/stock");
  if (!p.success) return back(to, "error", issue(p.error));
  const { qty, ...row } = p.data;
  const { error } = await sb.from("batches").insert({ ...row, qty_on_hand: qty });
  if (error) return back(to, "error", error.code === "23505" ? "Batch code already used for this variant" : "Could not add the batch");
  refreshShop();
  return back(to, "ok", `Added ${qty} to stock`);
}

export async function setBatchQty(fd: FormData) {
  const sb = await db();
  const to = returnTo(fd, "/admin/stock");
  const qty = Number(str(fd, "qty"));
  if (!Number.isInteger(qty) || qty < 0 || qty > 100000) return back(to, "error", "Enter a whole number");
  const { error } = await sb.from("batches").update({ qty_on_hand: qty }).eq("id", str(fd, "id"));
  if (error) return back(to, "error", "Quantity cannot go below what is reserved");
  refreshShop();
  return back(to, "ok", "Stock updated");
}

export async function deleteBatch(fd: FormData) {
  const sb = await db();
  const to = returnTo(fd, "/admin/stock");
  const { error, count } = await sb.from("batches").delete({ count: "exact" }).eq("id", str(fd, "id")).eq("qty_reserved", 0);
  if (error || !count) return back(to, "error", "Batches with reserved stock cannot be deleted");
  refreshShop();
  return back(to, "ok", "Batch deleted");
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
  await notifyShipmentUpdate(id, to === "delivered" ? "delivered" : "shipped");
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

// ---------- shipping ----------
export async function saveShippingSettings(fd: FormData) {
  const sb = await db();
  const n = (k: string) => Math.round(Number(str(fd, k)) * 100);
  const flat = n("flat"), free = n("free_min"), cod = n("cod_fee");
  if ([flat, free, cod].some((v) => !Number.isFinite(v) || v < 0 || v > 10_000_000)) return back("/admin/shipping", "error", "Enter valid amounts");
  const { error } = await sb.from("shipping_settings").upsert({ id: 1, flat_shipping_paise: flat, free_shipping_min_paise: free, cod_fee_paise: cod, updated_at: new Date().toISOString() });
  if (error) return back("/admin/shipping", "error", "Could not save. Run the 0007 migration first.");
  revalidateTag("shipping");
  return back("/admin/shipping", "ok", "Shipping charges saved");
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
