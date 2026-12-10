/**
 * WhatsApp click-to-chat helper.
 * Set NEXT_PUBLIC_WHATSAPP_NUMBER to the shop number with country code, digits only
 * (example: 919876543210). When it is missing or malformed, every WhatsApp entry point hides itself.
 */
const digits = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");

export const WHATSAPP_NUMBER = /^[1-9][0-9]{10,14}$/.test(digits) ? digits : "";

export function waLink(text: string): string | null {
  if (!WHATSAPP_NUMBER) return null;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "";
