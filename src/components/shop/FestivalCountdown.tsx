"use client";

import { useEffect, useState } from "react";
import { festivalTime, formatDay, orderByTime, type Festival } from "@/lib/festivals";
import { waLink } from "@/lib/whatsapp";

/** Shows the order-by date and days left. Counts down in the browser so a cached page never goes stale. */
export function FestivalCountdown({ festival: f }: { festival: Festival }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);

  const cutoff = orderByTime(f);
  const day = festivalTime(f);
  if (cutoff == null || day == null) return null;
  if (now != null && now > day) return null;

  const lastOrder = formatDay(cutoff);
  if (now == null) {
    return <p className="mt-3 text-base font-semibold">Order by {lastOrder} for {f.name}.</p>;
  }
  if (now > cutoff) {
    const help = waLink(`Hi Mother Select, can you still deliver for ${f.name}?`);
    return (
      <p className="mt-3 text-base font-semibold" role="status">
        The regular cut-off for {f.name} was {lastOrder}.{" "}
        {help && (
          <a href={help} target="_blank" rel="noopener noreferrer" className="underline">
            Ask us on WhatsApp about late orders.
          </a>
        )}
      </p>
    );
  }
  const left = Math.ceil((cutoff - now) / 86_400_000);
  return (
    <p className="mt-3 text-base font-semibold" role="status">
      Order by {lastOrder} for {f.name}. {left === 1 ? "Last day to order." : `${left} days left.`}
    </p>
  );
}
