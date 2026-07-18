"use client";

import { useEffect, useRef, useState } from "react";
import { updateHouseholdSettings } from "@/app/actions/settings";
import type { BoardState } from "@/lib/types";
import { BottomSheet } from "./BottomSheet";
import { fieldClass, primaryButtonClass } from "./ui";

export function SettingsSheet({
  open,
  board,
  unlockGeneration,
  onClose,
  onSaved,
  onUnauthorized,
  onToast,
}: {
  open: boolean;
  board: BoardState;
  unlockGeneration: number;
  onClose: () => void;
  onSaved: (board: BoardState) => void;
  onUnauthorized: () => void;
  onToast: (text: string, tone?: "success" | "error" | "info") => void;
}) {
  return (
    <BottomSheet open={open} title="Household settings" onClose={onClose}>
      {open ? (
        <SettingsFields
          key={`${board.household.id}-${open}`}
          board={board}
          unlockGeneration={unlockGeneration}
          onClose={onClose}
          onSaved={onSaved}
          onUnauthorized={onUnauthorized}
          onToast={onToast}
        />
      ) : null}
    </BottomSheet>
  );
}

function SettingsFields({
  board,
  unlockGeneration,
  onClose,
  onSaved,
  onUnauthorized,
  onToast,
}: {
  board: BoardState;
  unlockGeneration: number;
  onClose: () => void;
  onSaved: (board: BoardState) => void;
  onUnauthorized: () => void;
  onToast: (text: string, tone?: "success" | "error" | "info") => void;
}) {
  const [familyName, setFamilyName] = useState(board.household.family_name);
  const [newPin, setNewPin] = useState("");
  const [busy, setBusy] = useState(false);
  const retryAfterUnlock = useRef(false);
  const seenUnlock = useRef(unlockGeneration);

  async function submit() {
    if (busy) return;
    setBusy(true);
    try {
      const result = await updateHouseholdSettings({
        familyName,
        newPin: newPin || undefined,
      });
      if (!result.ok) {
        if (result.code === "UNAUTHORIZED") {
          retryAfterUnlock.current = true;
          onUnauthorized();
          onToast(result.error, "error");
          return;
        }
        onToast(result.error, "error");
        return;
      }
      retryAfterUnlock.current = false;
      onToast(result.message ?? "Saved", "success");
      onSaved(result.data);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (unlockGeneration === seenUnlock.current) return;
    seenUnlock.current = unlockGeneration;
    if (retryAfterUnlock.current) {
      void submit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlockGeneration]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="flex flex-col gap-4"
    >
      <label className="flex flex-col gap-1.5 text-base font-semibold text-ink">
        Family name
        <input
          value={familyName}
          onChange={(e) => setFamilyName(e.target.value)}
          maxLength={60}
          className={fieldClass}
          required
        />
      </label>
      <label className="flex flex-col gap-1.5 text-base font-semibold text-ink">
        New Parent PIN (optional)
        <input
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          value={newPin}
          onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
          maxLength={6}
          className={`${fieldClass} tracking-[0.3em]`}
          placeholder="Leave blank to keep current PIN"
        />
      </label>
      <button type="submit" disabled={busy} className={primaryButtonClass}>
        {busy ? "Saving…" : "Save settings"}
      </button>
    </form>
  );
}
