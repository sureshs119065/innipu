"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/supabase/browser";

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/auth/otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), next }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      const j = (await res?.json().catch(() => null)) as { error?: string } | null;
      return setError(j?.error ?? "Could not send the code. Check the email.");
    }
    setStep("code");
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await getBrowserClient().auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
    if (error) {
      setBusy(false);
      return setError("That code is wrong or expired.");
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <div className="mt-6 rounded-card bg-white shadow-sm ring-1 ring-ink/10 p-5">
      {step === "email" ? (
        <form onSubmit={send} className="space-y-4">
          <label className="block">
            <span className="label">Email</span>
            <input className="field" type="email" name="email" autoComplete="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <button disabled={busy} className="pill-btn w-full bg-flavor-mysore text-ink disabled:opacity-60">{busy ? "Sending…" : "Send code"}</button>
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-4">
          <p className="text-base">Code sent to <strong>{email}</strong>. You can also tap the link in the email.</p>
          <label className="block">
            <span className="label">Code from the email</span>
            <input className="field tracking-[0.4em]" name="code" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6,10}" maxLength={10} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
          </label>
          <button disabled={busy} className="pill-btn w-full bg-flavor-mysore text-ink disabled:opacity-60">{busy ? "Checking…" : "Log in"}</button>
          <button type="button" onClick={() => { setStep("email"); setCode(""); }} className="min-h-touch w-full text-base font-medium text-silk-700 underline">
            Use a different email
          </button>
        </form>
      )}
      {error && <p role="alert" className="mt-3 text-base text-red-700">{error}</p>}
    </div>
  );
}
