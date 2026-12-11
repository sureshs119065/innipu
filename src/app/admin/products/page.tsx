import Image from "next/image";
import Link from "next/link";
import { Pencil } from "lucide-react";
import { Banner, Btn, one, type SP } from "@/components/admin/ui";
import { ProductFields } from "@/components/admin/ProductFields";
import { saveProduct, toggleProduct } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth";
import { getAdminClient } from "@/lib/supabase/admin";

type StockRow = { variants: { batches: { qty_on_hand: number; qty_reserved: number; expires_on: string }[] }[] };

export default async function AdminProducts({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = one(sp.q).trim();
  let query = getAdminClient().from("products").select("id,name,slug,is_active,is_demo,town,image_url,variants(id,batches(qty_on_hand,qty_reserved,expires_on))").order("name");
  if (q) query = query.ilike("name", `%${q.replace(/[%_,]/g, "")}%`);
  const { data } = await query;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const stockOf = (p: StockRow) => p.variants.reduce((n, v) => n + v.batches.filter((b) => b.expires_on > today).reduce((m, b) => m + b.qty_on_hand - b.qty_reserved, 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-4xl font-extrabold">Products</h1>
        <Link href="/admin/products/import" className="inline-flex min-h-touch items-center rounded-full border border-ink/25 px-5 text-base font-semibold">Import from CSV</Link>
      </div>
      <Banner ok={one(sp.ok)} error={one(sp.error)} />
      <form className="flex gap-2" role="search">
        <input className="field" name="q" defaultValue={q} placeholder="Search products" aria-label="Search products" />
        <Btn tone="ghost">Search</Btn>
      </form>

      <details className="rounded-card bg-white shadow-sm ring-1 ring-ink/10 p-5">
        <summary className="flex min-h-touch cursor-pointer items-center font-display text-2xl font-bold">New product</summary>
        <form action={saveProduct} className="mt-3 space-y-3">
          <ProductFields />
          <Btn>Create</Btn>
        </form>
      </details>

      <ul className="grid gap-2 md:grid-cols-2">
        {(data ?? []).map((p) => (
          <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-white shadow-sm ring-1 ring-ink/10 p-4">
            <Link href={`/admin/products/${p.id}`} aria-hidden tabIndex={-1} className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-cream ring-1 ring-ink/10">
              {p.image_url && <Image src={p.image_url} alt="" fill sizes="56px" className="object-contain" />}
            </Link>
            <Link href={`/admin/products/${p.id}`} className="min-w-0 flex-1">
              <span className="block truncate font-semibold underline-offset-2 hover:underline">{p.name}</span>
              <span className="block text-sm text-ink/70">
                {p.variants.length} {p.variants.length === 1 ? "size" : "sizes"} · {stockOf(p as unknown as StockRow)} in stock{p.town ? ` · ${p.town}` : ""}{p.is_demo ? " · demo" : ""}{p.is_active ? "" : " · hidden"}
              </span>
            </Link>
            <Link href={`/admin/products/${p.id}`} className="inline-flex min-h-touch items-center gap-1.5 rounded-full bg-flavor-mysore px-4 text-base font-semibold text-ink">
              <Pencil size={16} aria-hidden /> Edit
            </Link>
            <form action={toggleProduct}>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="active" value={p.is_active ? "0" : "1"} />
              <Btn tone="ghost">{p.is_active ? "Hide" : "Show"}</Btn>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}

