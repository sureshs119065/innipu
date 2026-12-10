import { Star } from "lucide-react";
import { getPublicClient } from "@/lib/supabase/public";
import { getAdminClient } from "@/lib/supabase/admin";
import { formatDate } from "@/lib/order-status";
import { isMockData } from "@/lib/shop/mock-catalog";
import { mockReviewsFor } from "@/lib/shop/mock-reviews";

type Row = { id: string; rating: number; title: string | null; body: string | null; created_at: string; user_id: string };

/** Approved reviews only. Every review comes from a delivered order (enforced by RLS on insert). */
export async function Reviews({ productId }: { productId: string }) {
  const names = new Map<string, string>();
  let rows: Row[];
  if (isMockData() && process.env.NODE_ENV !== "production") {
    const mock = mockReviewsFor(productId);
    mock.forEach((m) => names.set(m.user_id, m.name));
    rows = mock;
  } else if (isMockData()) {
    return null;
  } else {
    const sb = getPublicClient();
    if (!sb) return null;
    const { data } = await sb
      .from("reviews")
      .select("id,rating,title,body,created_at,user_id")
      .eq("product_id", productId)
      .eq("is_approved", true)
      .order("created_at", { ascending: false })
      .limit(10);
    rows = (data ?? []) as Row[];
    if (rows.length) {
      try {
        const { data: p } = await getAdminClient().from("profiles").select("id,full_name").in("id", [...new Set(rows.map((r) => r.user_id))]);
        p?.forEach((x) => x.full_name && names.set(x.id, x.full_name.split(" ")[0]));
      } catch {
        /* Names are optional. */
      }
    }
  }

  return (
    <section className="mt-8" aria-labelledby="reviews-h">
      <h2 id="reviews-h" className="font-display text-3xl font-extrabold">Reviews</h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-base text-ink/80">No reviews yet. Buyers can review from their order page after delivery.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {rows.map((r) => (
            <li key={r.id} className="rounded-card bg-white shadow-sm ring-1 ring-ink/10 p-5">
              <div className="flex items-center gap-1" role="img" aria-label={`${r.rating} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} size={18} aria-hidden className={n <= r.rating ? "fill-flavor-mysore text-flavor-mysore" : "text-ink/40"} />
                ))}
              </div>
              {r.title && <p className="mt-2 font-display text-xl font-bold">{r.title}</p>}
              {r.body && <p className="mt-1 whitespace-pre-line text-base text-ink/80">{r.body}</p>}
              <p className="mt-2 text-sm text-ink/70">
                {names.get(r.user_id) ?? "Customer"} · <span className="font-semibold text-silk-700">Verified buyer</span> · {formatDate(r.created_at)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
