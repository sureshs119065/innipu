import { Star } from "lucide-react";
import { Banner, Btn, one, Pill, type SP } from "@/components/admin/ui";
import { moderateReview } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth";
import { getAdminClient } from "@/lib/supabase/admin";
import { formatDate } from "@/lib/order-status";

type R = { id: string; rating: number; title: string | null; body: string | null; created_at: string; is_approved: boolean; products: { name: string } | null; profiles: { full_name: string | null } | null };

export default async function AdminReviews({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const approved = one(sp.tab) === "approved";
  const { data } = await getAdminClient()
    .from("reviews")
    .select("id,rating,title,body,created_at,is_approved,products(name),profiles(full_name)")
    .eq("is_approved", approved)
    .order("created_at", { ascending: false })
    .limit(50);
  const rows = (data ?? []) as unknown as R[];

  const act = (id: string, op: string, label: string, tone: "main" | "ghost" | "danger") => (
    <form action={moderateReview}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="op" value={op} />
      <Btn tone={tone}>{label}</Btn>
    </form>
  );

  return (
    <div className="space-y-4">
      <h1 className="font-display text-4xl font-extrabold">Reviews</h1>
      <Banner ok={one(sp.ok)} error={one(sp.error)} />
      <div className="flex gap-2">
        <Pill href="/admin/reviews" active={!approved}>Waiting</Pill>
        <Pill href="/admin/reviews?tab=approved" active={approved}>Published</Pill>
      </div>
      {rows.length === 0 ? <p className="text-base text-ink/70">Nothing here.</p> : (
        <ul className="grid gap-3 md:grid-cols-2">
          {rows.map((r) => (
            <li key={r.id} className="rounded-card bg-white shadow-sm ring-1 ring-ink/10 p-5">
              <p className="font-semibold">{r.products?.name}</p>
              <div className="mt-1 flex" role="img" aria-label={`${r.rating} out of 5`}>
                {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={18} aria-hidden className={n <= r.rating ? "fill-flavor-mysore text-flavor-mysore" : "text-ink/40"} />)}
              </div>
              {r.title && <p className="mt-2 font-semibold">{r.title}</p>}
              {r.body && <p className="mt-1 whitespace-pre-line text-base text-ink/80">{r.body}</p>}
              <p className="mt-2 text-sm text-ink/70">{r.profiles?.full_name ?? "Customer"} · verified buyer · {formatDate(r.created_at)}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {approved ? act(r.id, "hide", "Unpublish", "ghost") : act(r.id, "approve", "Approve", "main")}
                {act(r.id, "delete", "Delete", "danger")}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
