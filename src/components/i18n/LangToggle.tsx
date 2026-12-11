"use client";

import { useEffect } from "react";
import { useLang } from "@/stores/lang";

export function LangToggle() {
  const { lang, setLang } = useLang();
  useEffect(() => {
    try {
      if (localStorage.getItem("mother-select-lang") === "ta") setLang("ta");
    } catch {}
  }, [setLang]);
  return (
    <button
      type="button"
      onClick={() => setLang(lang === "en" ? "ta" : "en")}
      aria-label={lang === "en" ? "தமிழில் பார்க்க" : "View in English"}
      className="flex min-h-touch min-w-touch shrink-0 items-center justify-center rounded-full px-2 text-sm font-semibold text-cream hover:bg-white/10"
    >
      {lang === "en" ? "தமிழ்" : "EN"}
    </button>
  );
}
