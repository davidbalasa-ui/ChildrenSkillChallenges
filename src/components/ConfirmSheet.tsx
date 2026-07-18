"use client";

import { BottomSheet } from "./BottomSheet";

export function ConfirmSheet({
  open,
  title,
  message,
  confirmLabel,
  onConfirm,
  onClose,
  busy,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  busy?: boolean;
}) {
  return (
    <BottomSheet open={open} title={title} onClose={onClose}>
      <p className="mb-5 text-base leading-relaxed text-ink-soft">{message}</p>
      <div className="flex flex-col gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl bg-attention px-4 text-base font-semibold text-white disabled:opacity-60"
        >
          {busy ? "Working…" : confirmLabel}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-card-border bg-parchment px-4 text-base font-semibold text-ink"
        >
          Cancel
        </button>
      </div>
    </BottomSheet>
  );
}
