"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { selectSubtotal, useCart, type CartLine } from "@/stores/cart";
import { useShippingSettings } from "@/lib/use-shipping";
import { formatINR } from "@/lib/format";
import { STATES } from "@/lib/checkout/constants";
import { inr, trackEvent } from "@/lib/analytics";
import { payWithRazorpay } from "@/lib/razorpay/client";
import type { QuoteResponse } from "@/types/checkout";

type Method = "upi" | "card" | "cod";
type Session = { key: string; orderNumber: string; token: string; razorpay: { keyId: string; orderId: string; amountPaise: number } | null };

const field =
  "h-12 w-full rounded-2xl border border-ink/20 bg-white shadow-sm ring-1 ring-ink/10 px-4 text-base text-ink placeholder:text-ink/50 focus:border-silk-700";
const label = "mb-1 block text-base font-medium";

function toApiLines(lines: CartLine[]) {
  return lines.map((l) =>
    l.kind === "box" && l.box
      ? { kind: "box" as const, grams: l.box.grams, qty: l.qty, lines: l.box.lines.map((b) => ({ variantId: b.variantId, qty: b.qty })) }
      : { kind: "item" as const, variantId: l.variantId!, qty: l.qty },
  );
}

export type SavedAddress = { label?: string | null; full_name: string; phone: string; email: string; line1: string; line2: string | null; town: string; state: string; pincode: string };

export function CheckoutForm({ saved, addresses = [] }: { saved?: SavedAddress | null; addresses?: SavedAddress[] }) {
  const router = useRouter();
  const COD_FEE_PAISE = useShippingSettings().codFeePaise;
  const lines = useCart((s) => s.lines);
  const clear = useCart((s) => s.clear);
  const localSubtotal = useCart(selectSubtotal);
  const [ready, setReady] = useState(false);

  const [f, setF] = useState({ name: saved?.full_name ?? "", phone: saved?.phone ?? "", email: saved?.email ?? "", line1: saved?.line1 ?? "", line2: saved?.line2 ?? "", town: saved?.town ?? "", state: saved?.state ?? "Tamil Nadu", pincode: saved?.pincode ?? "", giftMessage: "" });
  const [method, setMethod] = useState<Method>("upi");
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<string | null>(null);
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const session = useRef<Session | null>(null);

  useEffect(() => {
    // When the browser blocks site storage the cart cannot be read back, and hydration never finishes. Do not wait for it.
    if (useCart.persist.hasHydrated() || !useCart.persist.getOptions().storage) setReady(true);
    return useCart.persist.onFinishHydration(() => setReady(true));
  }, []);

  const began = useRef(false);
  useEffect(() => {
    if (!ready || began.current || lines.length === 0) return;
    began.current = true;
    trackEvent("begin_checkout", {
      value: inr(localSubtotal),
      items: lines.map((l) => ({ item_id: l.variantId, item_name: l.name, item_variant: l.label, price: inr(l.unitPaise), quantity: l.qty })),
    });
  }, [ready, lines, localSubtotal]);

  const apiLines = useMemo(() => toApiLines(lines), [lines]);
  const pinOk = /^[1-9][0-9]{5}$/.test(f.pincode);

  useEffect(() => {
    if (!ready || apiLines.length === 0) return;
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      setQuoting(true);
      try {
        const res = await fetch("/api/checkout/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lines: apiLines, pincode: pinOk ? f.pincode : null, coupon, method }),
          signal: ctl.signal,
        });
        const json = await res.json();
        if (res.ok) {
          setQuote(json as QuoteResponse);
          setError(null);
        } else {
          setQuote(null);
          setError((json as { error?: string }).error ?? "Could not update prices.");
        }
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError("Could not update prices. Check your connection.");
      } finally {
        setQuoting(false);
      }
    }, 350);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [ready, apiLines, pinOk, f.pincode, coupon, method]);

  useEffect(() => {
    if (method === "cod" && quote && !quote.codAvailable) setMethod("upi");
  }, [method, quote]);

  const [pick, setPick] = useState(0);
  const useAddress = (i: number) => {
    const a = addresses[i];
    if (!a) return;
    setPick(i);
    setF((p) => ({ ...p, name: a.full_name, phone: a.phone, email: p.email || a.email, line1: a.line1, line2: a.line2 ?? "", town: a.town, state: a.state, pincode: a.pincode }));
  };
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    const payload = {
      lines: apiLines,
      coupon,
      method,
      pincode: f.pincode,
      name: f.name,
      phone: f.phone,
      email: f.email,
      line1: f.line1,
      line2: f.line2,
      town: f.town,
      state: f.state,
      giftMessage: f.giftMessage,
    };
    const key = JSON.stringify(payload);
    try {
      let s = session.current && session.current.key === key ? session.current : null;
      if (!s) {
        const res = await fetch("/api/checkout/place", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok) throw new Error((json as { error?: string }).error ?? "Could not place the order.");
        s = { key, ...(json as Omit<Session, "key">) };
        session.current = s;
      }
      if (!s.razorpay) {
        trackEvent("purchase", {
          transaction_id: s.orderNumber,
          value: inr(quote?.totalPaise ?? localSubtotal),
          items: (quote?.lines ?? []).map((q) => ({ item_name: q.name, item_variant: q.label, price: inr(q.totalPaise / q.qty), quantity: q.qty })),
        });
        clear();
        router.push(`/order/${s.orderNumber}?t=${s.token}`);
        return;
      }
      let paid;
      try {
        paid = await payWithRazorpay({
          keyId: s.razorpay.keyId,
          orderId: s.razorpay.orderId,
          amountPaise: s.razorpay.amountPaise,
          method: method === "card" ? "card" : "upi",
          name: f.name,
          phone: f.phone,
          email: f.email,
        });
      } catch (err) {
        if ((err as Error).message === "dismissed") {
          setError("Payment not completed. Your items are held for 15 minutes. Tap Pay to try again.");
          return;
        }
        throw err;
      }
      // The customer has already paid. A network or server hiccup here must not look like a failed payment:
      // the Razorpay webhook confirms the order, and the order page waits for it.
      let v: Response | null = null;
      try {
        v = await fetch("/api/checkout/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: s.token, ...paid }),
        });
      } catch {
        v = null;
      }
      if (v && !v.ok && v.status < 500) {
        const vj = (await v.json().catch(() => ({}))) as { error?: string };
        throw new Error(vj.error ?? "Payment could not be verified.");
      }
      trackEvent("purchase", {
        transaction_id: s.orderNumber,
        value: inr(quote?.totalPaise ?? localSubtotal),
        items: (quote?.lines ?? []).map((q) => ({ item_name: q.name, item_variant: q.label, price: inr(q.totalPaise / q.qty), quantity: q.qty })),
      });
      clear();
      router.push(`/order/${s.orderNumber}?t=${s.token}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return <p className="px-4 py-10 text-center text-base">Loading your cart</p>;
  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-screen-sm px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-extrabold">Your cart is empty</h1>
        <Link href="/shop" className="pill-btn mt-6 bg-flavor-mysore text-ink">
          Shop sweets
        </Link>
      </div>
    );
  }

  const total = quote?.totalPaise ?? localSubtotal;
  const methods: { id: Method; title: string; note: string; disabled?: boolean }[] = [
    { id: "upi", title: "UPI", note: "GPay, PhonePe, Paytm and more" },
    { id: "card", title: "Card", note: "Credit or debit card" },
    {
      id: "cod",
      title: "Cash on delivery",
      note: quote && !quote.codAvailable ? "Not available for this pincode" : `${formatINR(COD_FEE_PAISE)} handling fee`,
      disabled: Boolean(quote && !quote.codAvailable),
    },
  ];

  return (
    <form onSubmit={submit} className="mx-auto max-w-screen-sm space-y-8 px-4 pb-48 pt-6" noValidate={false}>
      <h1 className="font-display text-4xl font-extrabold">Checkout</h1>

      <fieldset className="space-y-3">
        <legend className="mb-2 font-display text-2xl font-bold">Contact</legend>
        <div>
          <label htmlFor="name" className={label}>Full name</label>
          <input id="name" required minLength={2} maxLength={80} autoComplete="name" value={f.name} onChange={set("name")} className={field} />
        </div>
        <div>
          <label htmlFor="phone" className={label}>Mobile number</label>
          <input id="phone" required inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} autoComplete="tel-national" value={f.phone} onChange={(e) => setF((p) => ({ ...p, phone: e.target.value.replace(/\D/g, "") }))} className={field} />
        </div>
        <div>
          <label htmlFor="email" className={label}>Email (optional)</label>
          <input id="email" type="email" maxLength={120} autoComplete="email" value={f.email} onChange={set("email")} className={field} />
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-2 font-display text-2xl font-bold">Delivery address</legend>
        {addresses.length > 0 && (
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Saved addresses">
            {addresses.map((a, i) => (
              <button key={i} type="button" role="radio" aria-checked={pick === i} onClick={() => useAddress(i)}
                className={`rounded-2xl px-3 py-2 text-left text-sm ring-1 ${pick === i ? "bg-flavor-mysore ring-ink" : "bg-white ring-ink/20"}`}>
                <span className="block font-semibold">{a.label || a.full_name}</span>
                <span className="block text-ink/70">{a.line1}, {a.town} {a.pincode}</span>
              </button>
            ))}
            <Link href="/account/addresses" className="rounded-2xl px-3 py-2 text-sm font-semibold text-silk-700 underline">Manage addresses</Link>
          </div>
        )}
        <div>
          <label htmlFor="line1" className={label}>Address line 1</label>
          <input id="line1" required minLength={3} maxLength={120} autoComplete="address-line1" value={f.line1} onChange={set("line1")} className={field} />
        </div>
        <div>
          <label htmlFor="line2" className={label}>Address line 2 (optional)</label>
          <input id="line2" maxLength={120} autoComplete="address-line2" value={f.line2} onChange={set("line2")} className={field} />
        </div>
        <div>
          <label htmlFor="pincode" className={label}>Pincode</label>
          <input id="pincode" required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} autoComplete="postal-code" value={f.pincode} onChange={(e) => setF((p) => ({ ...p, pincode: e.target.value.replace(/\D/g, "") }))} className={field} />
        </div>
        <div>
          <label htmlFor="town" className={label}>Town or city</label>
          <input id="town" required minLength={2} maxLength={60} autoComplete="address-level2" value={f.town} onChange={set("town")} className={field} />
        </div>
        <div>
          <label htmlFor="state" className={label}>State</label>
          <select id="state" required autoComplete="address-level1" value={f.state} onChange={set("state")} className={field}>
            {STATES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        {quote?.transitDays != null && !quote.blocked && (
          <p className="text-base text-silk-700" role="status">Delivers in about {quote.transitDays} days.</p>
        )}
      </fieldset>

      <div>
        <label htmlFor="gift" className="mb-1 block font-display text-2xl font-bold">Gift message (optional)</label>
        <textarea id="gift" rows={3} maxLength={300} value={f.giftMessage} onChange={set("giftMessage")} className="w-full rounded-2xl border border-ink/20 bg-white shadow-sm ring-1 ring-ink/10 p-4 text-base text-ink focus:border-silk-700" />
        <p className="mt-1 text-sm text-ink/70">{f.giftMessage.length}/300</p>
      </div>

      <div>
        <label htmlFor="coupon" className="mb-1 block font-display text-2xl font-bold">Coupon</label>
        <div className="flex gap-2">
          <input id="coupon" maxLength={32} autoCapitalize="characters" value={couponInput} onChange={(e) => setCouponInput(e.target.value.trim())} className={field} />
          <button
            type="button"
            onClick={() => setCoupon(couponInput || null)}
            className="min-h-12 rounded-full bg-ink px-6 font-display text-lg font-bold text-cream"
          >
            Apply
          </button>
        </div>
        <p role="status" className={`mt-1 min-h-6 text-base ${quote?.couponError ? "text-red-700" : "text-silk-700"}`}>
          {quote?.couponError ?? (quote?.couponCode ? `${quote.couponCode} applied` : "")}
        </p>
      </div>

      <fieldset>
        <legend className="mb-2 font-display text-2xl font-bold">Payment</legend>
        <div className="space-y-2">
          {methods.map((m) => (
            <div key={m.id}>
              <input type="radio" name="method" id={`m-${m.id}`} checked={method === m.id} disabled={m.disabled} onChange={() => setMethod(m.id)} className="peer sr-only" />
              <label
                htmlFor={`m-${m.id}`}
                className="flex min-h-[56px] cursor-pointer flex-col justify-center rounded-2xl border border-ink/25 px-4 py-2 peer-checked:border-silk-700 peer-checked:bg-silk-400/30 peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-silk-700 peer-disabled:cursor-not-allowed peer-disabled:opacity-50"
              >
                <span className="text-lg font-semibold">{m.title}</span>
                <span className="text-sm text-ink/80">{m.note}</span>
              </label>
            </div>
          ))}
        </div>
      </fieldset>

      <section aria-labelledby="sum" className="rounded-card bg-white shadow-sm ring-1 ring-ink/10 p-5">
        <h2 id="sum" className="mb-3 font-display text-2xl font-bold">Summary</h2>
        <ul className="space-y-1 text-base">
          {(quote?.lines ?? lines.map((l) => ({ name: l.name, label: l.label, qty: l.qty, totalPaise: l.unitPaise * l.qty }))).map((l, i) => (
            <li key={i} className="flex justify-between gap-3">
              <span className="min-w-0">{l.name} <span className="text-ink/70">× {l.qty}</span></span>
              <span>{formatINR(l.totalPaise)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1 border-t border-ink/10 pt-3 text-base">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatINR(quote?.subtotalPaise ?? localSubtotal)}</dd></div>
          {quote && quote.discountPaise > 0 && (
            <div className="flex justify-between text-silk-700"><dt>Discount</dt><dd>-{formatINR(quote.discountPaise)}</dd></div>
          )}
          <div className="flex justify-between"><dt>Shipping{quote && quote.codFeePaise > 0 ? " and COD fee" : ""}</dt><dd>{quote ? (quote.shippingPaise === 0 ? "Free" : formatINR(quote.shippingPaise)) : "At pay"}</dd></div>
          {quote && <div className="flex justify-between text-ink/70"><dt>GST included</dt><dd>{formatINR(quote.taxPaise)}</dd></div>}
        </dl>
      </section>

      <p role="alert" className="min-h-6 text-base text-red-700">{quote?.blocked ?? error}</p>

      <div className="fixed inset-x-0 bottom-[calc(72px+env(safe-area-inset-bottom,0px))] z-40 lg:bottom-0 border-t border-ink/10 bg-cream/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-screen-sm items-center gap-3">
          <div className="min-w-0">
            <p className="text-sm text-ink/70">Total</p>
            <p className="font-display text-2xl font-extrabold">{formatINR(total)}</p>
          </div>
          <button
            type="submit"
            disabled={busy || quoting || Boolean(quote?.blocked) || !quote}
            className="pill-btn ml-auto min-w-0 flex-1 bg-silk-400 px-4 text-ink disabled:opacity-50"
          >
            {busy ? "Please wait" : method === "cod" ? "Place order" : "Pay now"}
          </button>
        </div>
      </div>
    </form>
  );
}
