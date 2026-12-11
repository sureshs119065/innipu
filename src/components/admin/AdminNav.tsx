"use client";

import { usePathname } from "next/navigation";
import { Pill } from "@/components/admin/ui";

const LINKS = [
  ["/admin", "Dashboard"],
  ["/admin/orders", "Orders"],
  ["/admin/products", "Products"],
  ["/admin/stock", "Stock & batches"],
  ["/admin/coupons", "Coupons"],
  ["/admin/shipping", "Shipping"],
  ["/admin/reviews", "Reviews"],
] as const;

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2">
      {LINKS.map(([href, label]) => (
        <Pill key={href} href={href} active={href === "/admin" ? path === href : path.startsWith(href)}>{label}</Pill>
      ))}
    </nav>
  );
}
