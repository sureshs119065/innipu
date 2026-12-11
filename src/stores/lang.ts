import { create } from "zustand";

export type Lang = "en" | "ta";

export const useLang = create<{ lang: Lang; setLang: (lang: Lang) => void }>((set) => ({
  lang: "en",
  setLang: (lang) => {
    set({ lang });
    document.documentElement.lang = lang;
    try {
      localStorage.setItem("mother-select-lang", lang);
    } catch {}
  },
}));
