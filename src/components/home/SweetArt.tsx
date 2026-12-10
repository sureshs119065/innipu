import type { Flavor } from "@/lib/flavors";

export function SweetArt({ slug, accent, className = "h-28 w-auto" }: { slug: Flavor["slug"]; accent: string; className?: string }) {
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true">
      {slug === "mysore-pak" && (
        <g>
          <rect x="30" y="22" width="100" height="76" rx="14" fill={accent} />
          {[50, 76, 102, 62, 90].map((x, i) => (
            <circle key={i} cx={x} cy={[44, 40, 48, 70, 74][i]} r="5" fill="#0b1226" opacity="0.25" />
          ))}
        </g>
      )}
      {slug === "palkova" && (
        <g>
          <circle cx="62" cy="62" r="34" fill={accent} />
          <circle cx="102" cy="58" r="30" fill={accent} opacity="0.75" />
          <circle cx="62" cy="62" r="6" fill="#5fd6a8" />
          <circle cx="104" cy="56" r="5" fill="#5fd6a8" />
        </g>
      )}
      {slug === "halwa" && (
        <path d="M20 70 C40 20 60 100 80 55 C100 10 120 100 140 50" fill="none" stroke={accent} strokeWidth="22" strokeLinecap="round" />
      )}
      {slug === "laddu" && (
        <g>
          <circle cx="80" cy="60" r="40" fill={accent} />
          {[[64, 46], [92, 44], [78, 62], [60, 76], [98, 74], [80, 34]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="4" fill="#fff0cc" />
          ))}
        </g>
      )}
      {slug === "petti" && (
        <g>
          <rect x="44" y="40" width="72" height="62" rx="12" fill={accent} />
          <rect x="38" y="26" width="84" height="22" rx="11" fill="#f7c948" />
          <rect x="56" y="60" width="48" height="26" rx="8" fill="#fff6e3" />
        </g>
      )}
    </svg>
  );
}
