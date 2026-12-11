"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { selectSubtotal, useCart } from "@/stores/cart";
import { formatINR } from "@/lib/format";
import { MAX_LINE_QTY } from "@/lib/shop/constants";
import { useShippingSettings } from "@/lib/use-shipping";

export function CartDrawer() {
  const lines = useCart((s) => s.lines);
  const open = useCart((s) => s.open);
  const setOpen = useCart((s) => s.setOpen);
  const setQty = useCart((s) => s.setQty);
  const remove = useCart((s) => s.remove);
  const subtotal = useCart(selectSubtotal);
  const FREE_SHIPPING_MIN_PAISE = useShippingSettings().freeMinPaise;

  useEffect(() => {
    void useCart.persist.rehydrate();
  }, []);

  const close = () => setOpen(false);
  const toFree = Math.max(0, FREE_SHIPPING_MIN_PAISE - subtotal);
  const pct = Math.min(100, FREE_SHIPPING_MIN_PAISE ? Math.round((subtotal / FREE_SHIPPING_MIN_PAISE) * 100) : 100);

  return (
    <Sheet
      open={open}
      onClose={close}
      title="Your cart"
      side="right"
      footer={
        lines.length > 0 ? (
          <div className="space-y-3">
            <div>
              <p className="text-base font-medium" role="status">
                {toFree === 0 ? "You have free shipping." : `Add ${formatINR(toFree)} more for free shipping.`}
              </p>
              <div
                role="progressbar"
                aria-label="Progress to free shipping"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
                className="mt-2 h-2 overflow-hidden rounded-full bg-ink/10"
              >
                <div className="h-full rounded-full bg-silk-700" style={{ width: `${pct}%` }} />
              </div>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-base font-medium">Subtotal</span>
              <span className="font-display text-2xl font-extrabold">{formatINR(subtotal)}</span>
            </div>
            <p className="text-sm text-ink/70">Includes GST. Shipping and coupons are calculated at checkout.</p>
            <Link
              href="/checkout"
              onClick={close}
              className="pill-btn w-full bg-silk-400 text-ink"
            >
              Checkout
            </Link>
          </div>
        ) : null
      }
    >
      {lines.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-16 text-center">
          <p className="font-display text-xl font-bold">Your cart is empty</p>
          <Link href="/shop" onClick={close} className="pill-btn bg-flavor-mysore text-ink">
            Shop sweets
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-ink/10">
          {lines.map((l) => (
            <li key={l.key} className="py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-display text-lg font-bold leading-tight">{l.name}</p>
                  <p className="text-sm text-ink/70">{l.label}</p>
                </div>
                <p className="shrink-0 font-semibold">{formatINR(l.unitPaise * l.qty)}</p>
              </div>
              {l.box && (
                <ul className="mt-2 space-y-0.5 text-sm text-ink/80">
                  {l.box.lines.map((b) => (
                    <li key={b.variantId}>
                      {b.qty} × {b.name}
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 flex items-center justify-between">
                <div className="flex items-center gap-1 rounded-full bg-ink/10 p-1">
                  <button
                    type="button"
                    aria-label={`Decrease ${l.name}`}
                    disabled={l.qty <= 1}
                    onClick={() => setQty(l.key, l.qty - 1)}
                    className="flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-40"
                  >
                    <Minus size={18} aria-hidden />
                  </button>
                  <span className="w-8 text-center font-semibold" aria-live="polite">
                    {l.qty}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase ${l.name}`}
                    disabled={l.qty >= MAX_LINE_QTY}
                    onClick={() => setQty(l.key, l.qty + 1)}
                    className="flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-40"
                  >
                    <Plus size={18} aria-hidden />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => remove(l.key)}
                  aria-label={`Remove ${l.name}`}
                  className="flex h-11 min-w-touch items-center justify-center gap-1 rounded-full px-3 text-sm font-medium text-ink/80"
                >
                  <Trash2 size={18} aria-hidden /> Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
