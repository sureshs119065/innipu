import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin | INIPPU", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-screen-lg px-4 pb-12 pt-4">
      <p className="text-sm font-semibold uppercase tracking-wider text-silk-700">INIPPU admin</p>
      <AdminNav />
      <div className="mt-4">{children}</div>
    </div>
  );
}
