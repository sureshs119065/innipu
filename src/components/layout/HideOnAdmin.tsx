"use client";

import { usePathname } from "next/navigation";

/** Storefront header, bottom bar and footer are not shown inside /admin, which has its own navigation. */
export function HideOnAdmin({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  return <>{children}</>;
}
