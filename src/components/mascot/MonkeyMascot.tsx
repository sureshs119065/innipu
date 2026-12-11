"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useMonkey } from "@/stores/monkey";
import { MonkeyStatic } from "./MonkeyStatic";
import { SceneBoundary } from "@/components/three/SceneBoundary";
import { canUse3D } from "@/lib/webgl";

// The 3D code (three.js + react-three-fiber) lives in its own lazy chunk.
const MonkeyScene = dynamic(() => import("./MonkeyScene").then((m) => m.MonkeyScene), { ssr: false });

const HIDE_ON = ["/admin", "/checkout", "/order"];

type Nav = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

function decideMode(): "static" | "3d" {
  try {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "static";
    if (!canUse3D()) return "static";
    const n = navigator as Nav;
    const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
    if (n.connection?.saveData) return "static";
    if (n.deviceMemory !== undefined && n.deviceMemory <= 2) return "static";
    if (!apple && navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency <= 4) return "static";
    return "3d";
  } catch {
    return "static";
  }
}

export function MonkeyMascot() {
  const pathname = usePathname();
  const mode = useMonkey((s) => s.mode);
  const layerRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const hitRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const run = () => useMonkey.getState().setMode(decideMode());
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(run);
    else window.setTimeout(run, 1200);
  }, []);

  if (HIDE_ON.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;
  if (mode === "off") return null;
  if (mode === "static") return <MonkeyStatic />;

  return (
    <div className="pointer-events-none fixed inset-0 z-30">
      <div aria-hidden className="absolute inset-0">
        <SceneBoundary onError={() => useMonkey.getState().setMode("static")}>
          <MonkeyScene layerRef={layerRef} bubbleRef={bubbleRef} hitRef={hitRef} />
        </SceneBoundary>
      </div>
      <div ref={layerRef} aria-hidden className="absolute inset-0 overflow-hidden" />
      <div
        ref={bubbleRef}
        aria-hidden
        className="absolute left-0 top-0 whitespace-nowrap rounded-2xl border-2 border-ink bg-white px-3 py-1.5 text-center font-display text-sm font-extrabold leading-tight text-ink opacity-0 shadow-[0_3px_0_0_#0B1226] transition-opacity duration-200 will-change-transform"
      >
        <span data-msg className="block" />
        <span data-count className="block text-xs font-semibold text-ink/80" />
      </div>
      <button
        ref={hitRef}
        type="button"
        aria-label="Tickle the monkey"
        onClick={() => useMonkey.getState().tap()}
        className="absolute left-0 top-0 h-11 w-11 rounded-full bg-transparent"
        style={{ transform: "translate3d(-200px,0,0)", pointerEvents: "none" }}
      />
    </div>
  );
}
