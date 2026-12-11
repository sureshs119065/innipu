const COLORS = ["#FF9EC4", "#F7C948", "#5FD6A8", "#FF9F4A", "#FF8C7A"];

function Candy({ kind, color }: { kind: number; color: string }) {
  switch (kind % 5) {
    case 0: // wrapped sweet
      return (
        <svg viewBox="0 0 64 40" className="h-full w-full">
          <path d="M2 4 L18 20 L2 36 Z" fill={color} />
          <path d="M62 4 L46 20 L62 36 Z" fill={color} />
          <ellipse cx="32" cy="20" rx="19" ry="15" fill={color} stroke="#0B1226" strokeWidth="2.5" />
          <path d="M22 14 Q32 8 42 14" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".7" />
        </svg>
      );
    case 1: // lollipop
      return (
        <svg viewBox="0 0 40 64" className="h-full w-full">
          <rect x="18" y="28" width="4" height="34" rx="2" fill="#0B1226" />
          <circle cx="20" cy="20" r="17" fill={color} stroke="#0B1226" strokeWidth="2.5" />
          <path d="M20 20 m0 -3 a3 3 0 1 1 -3 3 a7 7 0 1 1 7 7 a11 11 0 1 1 -11 -11" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity=".85" />
        </svg>
      );
    case 2: // star
      return (
        <svg viewBox="0 0 48 48" className="h-full w-full">
          <polygon points="24,3 30,18 46,19 34,30 38,45 24,37 10,45 14,30 2,19 18,18" fill={color} stroke="#0B1226" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      );
    case 3: // swirl gumdrop
      return (
        <svg viewBox="0 0 48 48" className="h-full w-full">
          <circle cx="24" cy="24" r="20" fill={color} stroke="#0B1226" strokeWidth="2.5" />
          <path d="M24 24 m0 -2 a2 2 0 1 1 -2 2 a5 5 0 1 1 5 5 a8 8 0 1 1 -8 -8" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity=".85" />
        </svg>
      );
    default: // sprinkle
      return (
        <svg viewBox="0 0 48 24" className="h-full w-full">
          <rect x="4" y="8" width="40" height="9" rx="4.5" fill={color} stroke="#0B1226" strokeWidth="2" />
        </svg>
      );
  }
}

// [left %, top %, size px, rotation deg, float seconds]
const SLOTS: [number, number, number, number, number][] = [
  [2, 6, 52, -14, 6],
  [90, 4, 44, 16, 7],
  [5, 38, 40, 10, 5.5],
  [92, 34, 56, -10, 6.5],
  [3, 70, 46, -18, 7.5],
  [90, 72, 40, 12, 5],
  [14, 90, 36, 20, 6],
  [78, 92, 48, -8, 7],
];

/** Floating candies for a section background. The section needs `relative isolate`. Purely decorative. */
export function CandyDecor({ seed = 0 }: { seed?: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {SLOTS.map(([l, t, size, rot, dur], i) => (
        <span
          key={i}
          className={`candy-float absolute opacity-60 ${i > 3 ? "hidden md:block" : ""}`}
          style={
            {
              left: `${l}%`,
              top: `${t}%`,
              width: size,
              height: size * 0.75,
              "--r": `${rot}deg`,
              "--d": `${dur}s`,
              animationDelay: `${-(i * 0.9)}s`,
            } as React.CSSProperties
          }
        >
          <Candy kind={i + seed} color={COLORS[(i + seed) % COLORS.length]} />
        </span>
      ))}
    </div>
  );
}
