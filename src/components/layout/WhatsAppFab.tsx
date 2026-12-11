"use client";

import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { waLink } from "@/lib/whatsapp";

/** Pages that already have a fixed bottom bar or their own WhatsApp entry point. */
const HIDE_ON = ["/checkout", "/shop/", "/admin", "/order"];

export function WhatsAppFab() {
  const pathname = usePathname();
  const href = waLink("Hi Mother Select, I have a question about your sweets.");
  if (!href || HIDE_ON.some((p) => pathname.startsWith(p))) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed right-4 z-40 flex min-h-touch items-center gap-2 rounded-full bg-[#0B7A3E] px-4 py-3 font-display text-lg font-bold text-white shadow-lg bottom-[calc(88px+env(safe-area-inset-bottom,0px))] lg:bottom-6"
    >
      <MessageCircle size={22} aria-hidden />
      <span className="hidden sm:inline">Chat on WhatsApp</span>
    </a>
  );
}
