"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageCircle, Minus, Plus, ShieldCheck } from "lucide-react";
import { useCart } from "@/stores/cart";
import { formatINR } from "@/lib/format";
import { MAX_LINE_QTY } from "@/lib/shop/constants";
import { SITE_URL, waLink } from "@/lib/whatsapp";
import type { Product } from "@/types/shop";

type Check = { ok: boolean; message: string } | null;

export function PurchasePanel({ product: p }: { product: Product }) {
  const addItem = useCart((s) => s.addItem);
  const first = p.variants.find((v) => v.availableQty > 0) ?? p.variants[0];
  const [variantId, setVariantId] = useState(first.id);
  const [qty, setQty] = useState(1);
  const [pin, setPin] = useState("");
  const [check, setCheck] = useState<Check>(null);
  const [busy, setBusy] = useState(false);

  const v = p.variants.find((x) => x.id === variantId) ?? first;
  const max = Math.min(MAX_LINE_QTY, v.availableQty);
  const soldOut = v.availableQty <= 0;
  const fssai = process.env.NEXT_PUBLIC_FSSAI_NUMBER;
  const waHref = waLink(
    `Hi Mother Select, I'd like to order ${p.name} (${v.label}) x ${qty}, ${formatINR(v.pricePaise * qty)}.${SITE_URL ? ` ${SITE_URL}/shop/${p.slug}` : ""}`,
  );
  const off = v.mrpPaise > v.pricePaise ? Math.round((1 - v.pricePaise / v.mrpPaise) * 100) : 0;

  async function checkPin(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[1-9][0-9]{5}$/.test(pin)) {
      setCheck({ ok: false, message: "Enter a valid 6-digit pincode." });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/pincode?pin=${pin}&slug=${encodeURIComponent(p.slug)}`);
      const json = (await res.json()) as { ok: boolean; message: string };
      setCheck(json);
    } catch {
      setCheck({ ok: false, message: "Could not check right now. Try again." });
    } finally {
      setBusy(false);
    }
  }

  function add() {
    addItem(
      { variantId: v.id, productSlug: p.slug, name: p.name, label: v.label, flavor: p.flavor, unitPaise: v.pricePaise },
      qty,
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-3">
        <p className="font-display text-4xl font-extrabold text-ink">{formatINR(v.pricePaise)}</p>
        {off > 0 && (
          <>
            <p className="text-lg text-ink/70 line-through">{formatINR(v.mrpPaise)}</p>
            <p className="rounded-full bg-silk-400 px-2.5 py-0.5 text-sm font-semibold text-ink">{off}% off</p>
          </>
        )}
      </div>
      <p className="text-sm text-ink/70">Inclusive of GST</p>

      <fieldset className="mt-5">
        <legend className="mb-2 text-base font-semibold">Weight</legend>
        <div className="flex flex-wrap gap-2">
          {p.variants.map((x) => (
            <div key={x.id}>
              <input
                type="radio"
                name="variant"
                id={`v-${x.id}`}
                value={x.id}
                checked={x.id === variantId}
                disabled={x.availableQty <= 0}
                onChange={() => {
                  setVariantId(x.id);
                  setQty(1);
                }}
                className="peer sr-only"
              />
              <label
                htmlFor={`v-${x.id}`}
                className="flex min-h-touch min-w-[88px] cursor-pointer items-center justify-center rounded-full border border-ink/30 px-5 text-base font-semibold peer-checked:border-silk-700 peer-checked:bg-silk-400 peer-checked:text-ink peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-silk-700 peer-disabled:cursor-not-allowed peer-disabled:opacity-50"
              >
                {x.label}
                {x.availableQty <= 0 ? " (sold out)" : ""}
              </label>
            </div>
          ))}
        </div>
      </fieldset>

      <div className="mt-5 flex items-center gap-4">
        <span className="text-base font-semibold" id="qty-label">
          Quantity
        </span>
        <div role="group" aria-labelledby="qty-label" className="flex items-center gap-1 rounded-full bg-ink/10 p-1">
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={qty <= 1}
            onClick={() => setQty(qty - 1)}
            className="flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-40"
          >
            <Minus size={18} aria-hidden />
          </button>
          <span className="w-8 text-center text-lg font-semibold" aria-live="polite">
            {qty}
          </span>
          <button
            type="button"
            aria-label="Increase quantity"
            disabled={qty >= max}
            onClick={() => setQty(qty + 1)}
            className="flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-40"
          >
            <Plus size={18} aria-hidden />
          </button>
        </div>
      </div>
      {!soldOut && v.availableQty <= 5 && <p className="mt-2 text-sm font-medium text-flavor-laddu">Only {v.availableQty} left</p>}

      <form onSubmit={checkPin} className="mt-6">
        <label htmlFor="pin" className="mb-2 block text-base font-semibold">
          Check delivery
        </label>
        <div className="flex gap-2">
          <input
            id="pin"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            pattern="[1-9][0-9]{5}"
            value={pin}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, ""));
              setCheck(null);
            }}
            placeholder="6-digit pincode"
            className="h-12 min-w-0 flex-1 rounded-full border border-ink/20 bg-white shadow-sm ring-1 ring-ink/10 px-5 text-base text-ink placeholder:text-ink/50 focus:border-silk-700"
          />
          <button
            type="submit"
            disabled={busy}
            className="min-h-12 rounded-full bg-ink px-6 font-display text-lg font-bold text-cream disabled:opacity-60"
          >
            {busy ? "Checking" : "Check"}
          </button>
        </div>
        <p role="status" className={`mt-2 min-h-6 text-base ${check ? (check.ok ? "text-silk-700" : "text-red-700") : ""}`}>
          {check?.message}
        </p>
      </form>

      {!soldOut && waHref && (
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex min-h-[52px] items-center justify-center gap-2 rounded-full border-2 border-[#0B7A3E] px-6 font-display text-lg font-bold text-[#0B7A3E]"
        >
          <MessageCircle size={20} aria-hidden /> Order on WhatsApp
        </a>
      )}

      <ul className="mt-5 space-y-2 rounded-2xl bg-white p-4 text-base text-ink/80 shadow-sm ring-1 ring-ink/10">
        {fssai && (
          <li className="flex items-start gap-2">
            <ShieldCheck size={20} aria-hidden className="mt-0.5 shrink-0 text-silk-700" />
            <span>FSSAI licence no. {fssai}</span>
          </li>
        )}
        <li className="flex items-start gap-2">
          <ShieldCheck size={20} aria-hidden className="mt-0.5 shrink-0 text-silk-700" />
          <span>Best within {p.shelfLifeDays} days of making. Batch and best-before date on every pack.</span>
        </li>
        <li className="flex items-start gap-2">
          <ShieldCheck size={20} aria-hidden className="mt-0.5 shrink-0 text-silk-700" />
          <span>
            Damaged on arrival? Replacement or refund.{" "}
            <Link href="/policies/refunds" className="font-semibold text-silk-700 underline">Refund policy</Link>
          </span>
        </li>
      </ul>

      <div className="fixed inset-x-0 bottom-[calc(72px+env(safe-area-inset-bottom,0px))] z-40 lg:static lg:mt-4 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none border-t border-ink/10 bg-cream/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-screen-sm items-center gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm text-ink/70">
              {v.label} × {qty}
            </p>
            <p className="font-display text-xl font-extrabold">{formatINR(v.pricePaise * qty)}</p>
          </div>
          <button
            type="button"
            onClick={add}
            disabled={soldOut}
            className="pill-btn ml-auto min-w-0 flex-1 bg-silk-400 px-4 text-ink disabled:opacity-50"
          >
            {soldOut ? "Sold out" : "Add to Cart"}
          </button>
        </div>
      </div>
    </div>
  );
}
