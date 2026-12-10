import Link from "next/link";
import type { InputHTMLAttributes, ReactNode } from "react";

export type SP = Promise<Record<string, string | string[] | undefined>>;
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function Banner({ ok, error }: { ok?: string; error?: string }) {
  if (!ok && !error) return null;
  return (
    <p role={error ? "alert" : "status"} className={`mb-4 rounded-2xl px-4 py-3 text-base font-medium text-ink ${error ? "bg-flavor-halwa" : "bg-silk-400"}`}>
      {error || ok}
    </p>
  );
}

export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-card bg-white shadow-sm ring-1 ring-ink/10 p-5 ${className}`}>
      {title && <h2 className="mb-3 font-display text-2xl font-bold">{title}</h2>}
      {children}
    </section>
  );
}

export function Field({ label, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input className="field" {...rest} />
    </label>
  );
}

export function Check({ label, name, defaultChecked }: { label: string; name: string; defaultChecked?: boolean }) {
  return (
    <label className="flex min-h-touch items-center gap-3 text-base">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="h-5 w-5 accent-silk-400" /> {label}
    </label>
  );
}

export function Btn({ children, tone = "main" }: { children: ReactNode; tone?: "main" | "ghost" | "danger" }) {
  const cls = tone === "main" ? "bg-flavor-mysore text-ink" : tone === "danger" ? "border border-flavor-halwa text-red-700" : "border border-ink/25";
  return <button className={`inline-flex min-h-touch items-center justify-center rounded-full px-5 text-base font-semibold ${cls}`}>{children}</button>;
}

export function Pill({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={`chip shrink-0 ${active ? "border-silk-400 bg-silk-400 text-ink" : ""}`}>
      {children}
    </Link>
  );
}
