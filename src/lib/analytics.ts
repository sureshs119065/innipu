import { track as vercelTrack } from "@vercel/analytics";

type Item = { item_id?: string; item_name: string; item_variant?: string; price: number; quantity: number };
type Params = { currency?: "INR"; value?: number; transaction_id?: string; items?: Item[] };

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

/** Client-only. Sends to GA4 (when NEXT_PUBLIC_GA_ID is set) and Vercel Analytics. */
export function trackEvent(name: "add_to_cart" | "begin_checkout" | "purchase", params: Params): void {
  if (typeof window === "undefined") return;
  try {
    window.gtag?.("event", name, { currency: "INR", ...params });
    vercelTrack(name, { value: params.value ?? 0, ...(params.transaction_id ? { transaction_id: params.transaction_id } : {}) });
  } catch {
    /* Analytics must never break the shop. */
  }
}

export const inr = (paise: number) => Math.round(paise) / 100;
