import { getAdminClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/format";
import { SITE } from "@/lib/seo";

/**
 * Order emails through Resend (https://resend.com). Everything here is best-effort:
 * a missing key or a failed send never affects the order or the payment.
 *
 * Env: RESEND_API_KEY, MAIL_FROM (a verified sender, e.g. "Mother Select <orders@yourdomain.com>"),
 * ADMIN_NOTIFY_EMAIL (one or more addresses, comma separated).
 */
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

async function sendEmail(to: string[], subject: string, html: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!key || !from || to.length === 0) return;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject, html }),
    cache: "no-store",
  });
}

type OrderRow = {
  id: string;
  order_number: string;
  access_token: string;
  payment_method: string | null;
  total_paise: number;
  contact_email: string | null;
  contact_phone: string;
  shipping_address: { full_name: string; line1: string; line2?: string; town: string; state: string; pincode: string };
  order_items: { product_name: string; variant_label: string; quantity: number; line_total_paise: number }[];
};

/** Call once, right after an order is confirmed (paid online, or placed as COD). */
export async function notifyOrderConfirmed(orderId: string): Promise<void> {
  try {
    if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) return;
    const { data } = await getAdminClient()
      .from("orders")
      .select("id,order_number,access_token,payment_method,total_paise,contact_email,contact_phone,shipping_address,order_items(product_name,variant_label,quantity,line_total_paise)")
      .eq("id", orderId)
      .single();
    const o = data as unknown as OrderRow | null;
    if (!o) return;

    const a = o.shipping_address;
    const items = o.order_items
      .map((i) => `<li>${esc(i.product_name)} ${esc(i.variant_label)} × ${i.quantity} - ${formatINR(i.line_total_paise)}</li>`)
      .join("");
    const cod = o.payment_method === "cod";
    const trackUrl = `${SITE}/order/${o.order_number}?t=${o.access_token}`;
    const admins = (process.env.ADMIN_NOTIFY_EMAIL ?? "").split(",").map((s) => s.trim()).filter(Boolean);

    const jobs: Promise<void>[] = [];
    if (o.contact_email) {
      jobs.push(
        sendEmail(
          [o.contact_email],
          `Order ${o.order_number} confirmed`,
          `<p>Hi ${esc(a.full_name)}, thank you for your order.</p>
<p>Order <b>${esc(o.order_number)}</b> - total <b>${formatINR(o.total_paise)}</b> (${cod ? "pay on delivery" : "paid"}).</p>
<ul>${items}</ul>
<p>Delivering to: ${esc(a.line1)}${a.line2 ? ", " + esc(a.line2) : ""}, ${esc(a.town)}, ${esc(a.state)} ${esc(a.pincode)}</p>
<p><a href="${trackUrl}">Track your order</a>. Keep this email: the link is your tracking page.</p>`,
        ),
      );
    }
    if (admins.length) {
      jobs.push(
        sendEmail(
          admins,
          `New order ${o.order_number} - ${formatINR(o.total_paise)} (${cod ? "COD" : "paid"})`,
          `<p>New order <b>${esc(o.order_number)}</b>, ${formatINR(o.total_paise)}, ${cod ? "cash on delivery" : "paid online"}.</p>
<p>${esc(a.full_name)}, ${esc(o.contact_phone)}<br>${esc(a.town)}, ${esc(a.state)} ${esc(a.pincode)}</p>
<ul>${items}</ul>
<p><a href="${SITE}/admin/orders/${o.id}">Open in admin</a></p>`,
        ),
      );
    }
    await Promise.allSettled(jobs);
  } catch {
    /* never block an order on an email */
  }
}
