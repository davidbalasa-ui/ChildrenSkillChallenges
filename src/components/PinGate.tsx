"use client";

import { useState } from "react";
import { unlockParent } from "@/app/actions/auth";
import { BottomSheet } from "./BottomSheet";
import { fieldClass, primaryButtonClass, secondaryButtonClass } from "./ui";

export function PinGate({
  open,
  onClose,
  onUnlocked,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  onUnlocked: () => void;
  onToast: (text: string, tone?: "success" | "error" | "info") => void;
}) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const result = await unlockParent(pin);
      if (!result.ok) {
        onToast(result.error, "error");
        return;
      }
      setPin("");
      onToast(result.message ?? "Unlocked", "success");
      onUnlocked();
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <BottomSheet open={open} title="Enter Parent PIN" onClose={onClose}>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-base font-semibold text-ink">
          6-digit PIN
          <input
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
            maxLength={6}
            className={`${fieldClass} tracking-[0.35em]`}
            required
          />
        </label>
        <button type="submit" disabled={busy || pin.length !== 6} className={primaryButtonClass}>
          {busy ? "Checking…" : "Unlock parent mode"}
        </button>
        <button type="button" disabled={busy} onClick={onClose} className={secondaryButtonClass}>
          Cancel
        </button>
      </form>
    </BottomSheet>
  );
}
