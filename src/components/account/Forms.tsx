"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Star } from "lucide-react";
import { saveAddress, saveProfile, submitReview } from "@/app/account/actions";
import { STATES } from "@/lib/checkout/constants";
import type { FormState } from "@/lib/validators/account";

type Action = (s: FormState, fd: FormData) => Promise<FormState>;

/** Submits without React's automatic form reset so typed values survive validation errors. */
function useForm(action: Action, resetOnOk = false) {
  const [state, run, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (resetOnOk && state?.ok) ref.current?.reset();
  }, [state, resetOnOk]);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => run(fd));
  };
  return { state, pending, ref, onSubmit };
}

function Status({ state }: { state: FormState }) {
  if (!state) return null;
  return (
    <p role={state.error ? "alert" : "status"} className={`text-base ${state.error ? "text-red-700" : "text-silk-700"}`}>
      {state.error ?? state.ok}
    </p>
  );
}

function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button disabled={pending} className="pill-btn bg-flavor-mysore text-ink disabled:opacity-60">
      {pending ? "Saving…" : children}
    </button>
  );
}

export function ProfileForm({ name, phone }: { name: string | null; phone: string | null }) {
  const f = useForm(saveProfile);
  return (
    <form ref={f.ref} onSubmit={f.onSubmit} className="space-y-4">
      <label className="block"><span className="label">Name</span><input className="field" name="full_name" autoComplete="name" defaultValue={name ?? ""} required /></label>
      <label className="block"><span className="label">Mobile (optional)</span><input className="field" name="phone" inputMode="numeric" autoComplete="tel-national" maxLength={10} defaultValue={phone ?? ""} /></label>
      <div className="flex flex-wrap items-center gap-3"><Submit pending={f.pending}>Save</Submit><Status state={f.state} /></div>
    </form>
  );
}

export type AddressRow = {
  id: string; label: string | null; full_name: string; phone: string; line1: string; line2: string | null;
  town: string; state: string; pincode: string; is_default: boolean;
};

export function AddressForm({ address }: { address?: AddressRow }) {
  const f = useForm(saveAddress, !address);
  const a = address;
  return (
    <form ref={f.ref} onSubmit={f.onSubmit} className="space-y-3">
      {a && <input type="hidden" name="id" value={a.id} />}
      <label className="block"><span className="label">Label (Home, Office)</span><input className="field" name="label" maxLength={30} defaultValue={a?.label ?? ""} /></label>
      <label className="block"><span className="label">Full name</span><input className="field" name="full_name" autoComplete="name" required defaultValue={a?.full_name} /></label>
      <label className="block"><span className="label">Mobile</span><input className="field" name="phone" inputMode="numeric" autoComplete="tel-national" maxLength={10} required defaultValue={a?.phone} /></label>
      <label className="block"><span className="label">House, street</span><input className="field" name="line1" autoComplete="address-line1" required defaultValue={a?.line1} /></label>
      <label className="block"><span className="label">Area, landmark (optional)</span><input className="field" name="line2" autoComplete="address-line2" defaultValue={a?.line2 ?? ""} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block"><span className="label">Town</span><input className="field" name="town" autoComplete="address-level2" required defaultValue={a?.town} /></label>
        <label className="block"><span className="label">Pincode</span><input className="field" name="pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} required defaultValue={a?.pincode} /></label>
      </div>
      <label className="block">
        <span className="label">State</span>
        <select className="field" name="state" required defaultValue={a?.state ?? "Tamil Nadu"}>
          {STATES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      <label className="flex min-h-touch items-center gap-3 text-base">
        <input type="checkbox" name="is_default" defaultChecked={a?.is_default} className="h-5 w-5 accent-silk-400" /> Default address
      </label>
      <div className="flex flex-wrap items-center gap-3"><Submit pending={f.pending}>{a ? "Update" : "Add address"}</Submit><Status state={f.state} /></div>
    </form>
  );
}

export function ReviewForm({ productId, productName, existing }: {
  productId: string; productName: string; existing?: { rating: number; title: string | null; body: string | null; is_approved: boolean };
}) {
  const f = useForm(submitReview);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  return (
    <form ref={f.ref} onSubmit={f.onSubmit} className="space-y-3">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating} />
      <fieldset>
        <legend className="label">Rate {productName}</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-pressed={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} className="flex min-h-touch min-w-touch items-center justify-center">
              <Star size={28} aria-hidden className={n <= rating ? "fill-flavor-mysore text-flavor-mysore" : "text-ink/50"} />
            </button>
          ))}
        </div>
      </fieldset>
      <label className="block"><span className="label">Title (optional)</span><input className="field" name="title" maxLength={120} defaultValue={existing?.title ?? ""} /></label>
      <label className="block"><span className="label">Your review (optional)</span><textarea className="field min-h-[96px]" name="body" maxLength={2000} defaultValue={existing?.body ?? ""} /></label>
      {existing && <p className="text-sm text-ink/70">{existing.is_approved ? "Published. Editing sends it for a fresh check." : "Waiting for approval."}</p>}
      <div className="flex flex-wrap items-center gap-3"><Submit pending={f.pending}>{existing ? "Update review" : "Post review"}</Submit><Status state={f.state} /></div>
    </form>
  );
}
