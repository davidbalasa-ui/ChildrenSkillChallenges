"use client";

import { useEffect, useRef, useState } from "react";
import { addBehaviorNote } from "@/app/actions/notes";
import type { BoardState } from "@/lib/types";
import { BEHAVIOR_NOTE_OPTIONS } from "@/lib/types";
import { fieldClass, primaryButtonClass } from "./ui";

export function BehaviorNoteSection({
  parentUnlocked,
  unlockGeneration,
  onSaved,
  onUnauthorized,
  onToast,
  onRequestUnlock,
}: {
  parentUnlocked: boolean;
  unlockGeneration: number;
  onSaved: (board: BoardState) => void;
  onUnauthorized: () => void;
  onToast: (text: string, tone?: "success" | "error" | "info") => void;
  onRequestUnlock: () => void;
}) {
  const [option, setOption] = useState<string>(BEHAVIOR_NOTE_OPTIONS[0]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const retryAfterUnlock = useRef(false);
  const seenUnlock = useRef(unlockGeneration);

  async function submit() {
    if (!parentUnlocked && !retryAfterUnlock.current) {
      onRequestUnlock();
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const result = await addBehaviorNote({ option, note });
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
      setNote("");
      onToast(result.message ?? "Note saved", "success");
      onSaved(result.data);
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

  if (!parentUnlocked) {
    return (
      <section className="rounded-3xl border border-card-border bg-card/80 p-4">
        <h2 className="font-display text-xl font-semibold text-ink">Behavior note</h2>
        <p className="mt-1 text-base text-ink-soft">
          Unlock parent mode to add a factual note. Notes never change challenge progress.
        </p>
        <button
          type="button"
          onClick={onRequestUnlock}
          className={`${primaryButtonClass} mt-3`}
        >
          Unlock to add note
        </button>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-card-border bg-card p-4 shadow-[var(--shadow)]">
      <h2 className="font-display text-xl font-semibold text-ink">Add behavior note</h2>
      <p className="mt-1 text-base text-ink-soft">
        Factual check-in only — does not change challenges or quest progress.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="mt-4 flex flex-col gap-3"
      >
        <label className="flex flex-col gap-1.5 text-base font-semibold text-ink">
          Note type
          <select
            value={option}
            onChange={(e) => setOption(e.target.value)}
            className={fieldClass}
          >
            {BEHAVIOR_NOTE_OPTIONS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-base font-semibold text-ink">
          Optional detail
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={300}
            rows={2}
            className={fieldClass}
            placeholder="Keep it short and factual"
          />
        </label>
        <button type="submit" disabled={busy} className={primaryButtonClass}>
          {busy ? "Saving…" : "Save note"}
        </button>
      </form>
    </section>
  );
}
