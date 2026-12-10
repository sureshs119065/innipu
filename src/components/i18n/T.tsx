"use client";

import { useLang } from "@/stores/lang";
import { tamilName } from "@/lib/tamil";

export function T({ en, ta }: { en: string; ta: string }) {
  return <>{useLang((s) => s.lang) === "ta" ? ta : en}</>;
}

export function ProductName({ name }: { name: string }) {
  return <>{useLang((s) => s.lang) === "ta" ? tamilName(name) : name}</>;
}
