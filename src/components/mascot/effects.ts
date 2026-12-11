export type BurstKind = "hearts" | "stars" | "crumbs" | "confetti" | "ice" | "sparkle";

const GLYPHS: Record<BurstKind, string[]> = {
  hearts: ["💖", "💕", "❤️"],
  stars: ["⭐", "✨", "🌟"],
  crumbs: ["🟤", "🥜", "✨"],
  confetti: ["🎉", "🎊", "🍬", "⭐", "🍭"],
  ice: ["❄️", "💨", "✨"],
  sparkle: ["✨", "⭐"],
};

const MAX_PARTICLES = 60;

/** Spawns short-lived emoji particles at a viewport position. Transform and opacity only. */
export function burst(layer: HTMLElement | null, kind: BurstKind, x: number, y: number, count = 8) {
  if (!layer || typeof layer.animate !== "function") return;
  const glyphs = GLYPHS[kind];
  for (let i = 0; i < count; i++) {
    if (layer.childElementCount >= MAX_PARTICLES) return;
    const el = document.createElement("span");
    el.textContent = glyphs[i % glyphs.length];
    el.style.cssText = `position:absolute;left:${x}px;top:${y}px;font-size:${14 + Math.random() * 14}px;line-height:1;will-change:transform,opacity;`;
    layer.appendChild(el);
    const ang = Math.random() * Math.PI * 2;
    const dist = 40 + Math.random() * 70;
    const dx = Math.cos(ang) * dist;
    const dy = Math.sin(ang) * dist - 30;
    const rot = (Math.random() - 0.5) * 240;
    const anim = el.animate(
      [
        { transform: "translate(-50%,-50%) scale(.4)", opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) rotate(${rot}deg) scale(1)`, opacity: 0 },
      ],
      { duration: 800 + Math.random() * 500, easing: "cubic-bezier(.2,.8,.3,1)" },
    );
    anim.onfinish = () => el.remove();
  }
}
