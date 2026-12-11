"use client";

import { useRef, useState } from "react";
import { useLang } from "@/stores/lang";

const LINES = {
  en: ["Hi friend!", "Ooh, candy!", "Tickle tickle!"],
  ta: ["வணக்கம் நண்பா!", "ஆஹா, மிட்டாய்!", "கிச்சு கிச்சு!"],
};

/** Fallback for no WebGL, reduced motion, data saver or weak devices: a still monkey that only reacts to a tap. */
export function MonkeyStatic() {
  const lang = useLang((s) => s.lang);
  const [msg, setMsg] = useState<string | null>(null);
  const [wiggle, setWiggle] = useState(false);
  const timer = useRef(0);

  const tap = () => {
    const list = LINES[lang];
    setMsg(list[Math.floor(Math.random() * list.length)]);
    setWiggle(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setMsg(null);
      setWiggle(false);
    }, 2000);
  };

  return (
    <div className="pointer-events-none fixed left-3 z-30 bottom-[calc(var(--nav-h)+12px+env(safe-area-inset-bottom,0px))] lg:bottom-4">
      {msg && (
        <p
          role="status"
          className="absolute bottom-full left-0 mb-1 whitespace-nowrap rounded-2xl border-2 border-ink bg-white px-3 py-1.5 font-display text-sm font-extrabold text-ink shadow-[0_3px_0_0_#0B1226]"
        >
          {msg}
        </p>
      )}
      <button
        type="button"
        onClick={tap}
        aria-label="Tickle the monkey"
        className={`pointer-events-auto block h-14 w-14 ${wiggle ? "monkey-wiggle" : ""}`}
      >
        <svg viewBox="0 0 64 64" aria-hidden className="h-full w-full drop-shadow-md">
          <circle cx="10" cy="30" r="9" fill="#8B5A2B" />
          <circle cx="54" cy="30" r="9" fill="#8B5A2B" />
          <circle cx="10" cy="30" r="5" fill="#FF9EC4" />
          <circle cx="54" cy="30" r="5" fill="#FF9EC4" />
          <circle cx="32" cy="34" r="22" fill="#8B5A2B" />
          <ellipse cx="32" cy="38" rx="15" ry="13" fill="#FFE3B8" />
          <ellipse cx="32" cy="44" rx="7" ry="5" fill="#F5C896" />
          <circle cx="25" cy="33" r="3.2" fill="#2A1620" />
          <circle cx="39" cy="33" r="3.2" fill="#2A1620" />
          <circle cx="26" cy="32" r="1" fill="#fff" />
          <circle cx="40" cy="32" r="1" fill="#fff" />
          <path d="M27 47 Q32 51 37 47" stroke="#5A1A2A" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M22 16 L32 2 L42 16 Z" fill="#FF8C7A" />
          <circle cx="32" cy="3" r="3" fill="#F7C948" />
        </svg>
      </button>
    </div>
  );
}
