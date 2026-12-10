"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  side?: "bottom" | "right";
  footer?: React.ReactNode;
  children: React.ReactNode;
};

const SIDE = {
  bottom:
    "inset-x-0 bottom-0 top-auto max-h-[88dvh] w-full max-w-none rounded-t-[28px]",
  right:
    "inset-y-0 right-0 left-auto h-dvh max-h-none w-[92vw] max-w-md rounded-l-[28px]",
} as const;

export function Sheet({ open, onClose, title, side = "bottom", footer, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`fixed m-0 overflow-hidden bg-cream p-0 text-ink backdrop:bg-night-950/70 open:flex open:flex-col ${SIDE[side]}`}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 px-5 pb-2 pt-4">
        <h2 id={titleId} className="font-display text-2xl font-extrabold">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-ink/10"
        >
          <X size={22} aria-hidden />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">{children}</div>
      {footer && (
        <div className="shrink-0 border-t border-ink/10 bg-cream px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-4">
          {footer}
        </div>
      )}
    </dialog>
  );
}
