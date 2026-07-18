"use client";

import { useEffect, useRef, useState } from "react";
import { addChallenge, updateChallenge } from "@/app/actions/challenges";
import type { BoardState, Challenge, ChallengeCategory } from "@/lib/types";
import { CHALLENGE_CATEGORIES } from "@/lib/types";
import { BottomSheet } from "./BottomSheet";
import { fieldClass, primaryButtonClass } from "./ui";

export function ChallengeFormSheet({
  open,
  challenge,
  unlockGeneration,
  onClose,
  onSaved,
  onUnauthorized,
  onToast,
}: {
  open: boolean;
  challenge: Challenge | null;
  unlockGeneration: number;
  onClose: () => void;
  onSaved: (board: BoardState) => void;
  onUnauthorized: () => void;
  onToast: (text: string, tone?: "success" | "error" | "info") => void;
}) {
  return (
    <BottomSheet
      open={open}
      title={challenge ? "Edit challenge" : "Add challenge"}
      onClose={onClose}
    >
      {open ? (
        <ChallengeFormFields
          key={challenge?.id ?? "new"}
          challenge={challenge}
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

function ChallengeFormFields({
  challenge,
  unlockGeneration,
  onClose,
  onSaved,
  onUnauthorized,
  onToast,
}: {
  challenge: Challenge | null;
  unlockGeneration: number;
  onClose: () => void;
  onSaved: (board: BoardState) => void;
  onUnauthorized: () => void;
  onToast: (text: string, tone?: "success" | "error" | "info") => void;
}) {
  const [title, setTitle] = useState(challenge?.title ?? "");
  const [category, setCategory] = useState<ChallengeCategory>(
    challenge?.category ?? "Room",
  );
  const [description, setDescription] = useState(challenge?.description ?? "");
  const [successCondition, setSuccessCondition] = useState(
    challenge?.success_condition ?? "",
  );
  const [timeTarget, setTimeTarget] = useState(challenge?.time_target ?? "");
  const [badgeIcon, setBadgeIcon] = useState(challenge?.badge_icon ?? "🎯");
  const [busy, setBusy] = useState(false);
  const retryAfterUnlock = useRef(false);
  const seenUnlock = useRef(unlockGeneration);

  async function submit() {
    if (busy) return;
    setBusy(true);
    try {
      const payload = {
        title,
        category,
        description,
        successCondition,
        timeTarget,
        badgeIcon,
      };
      const result = challenge
        ? await updateChallenge({ challengeId: challenge.id, ...payload })
        : await addChallenge(payload);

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
    // intentionally resume only when unlockGeneration changes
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
        Title
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={80}
          className={fieldClass}
          required
        />
      </label>
      <label className="flex flex-col gap-1.5 text-base font-semibold text-ink">
        Category
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as ChallengeCategory)}
          className={fieldClass}
        >
          {CHALLENGE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-base font-semibold text-ink">
        Description
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={500}
          rows={3}
          className={fieldClass}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-base font-semibold text-ink">
        Success condition
        <textarea
          value={successCondition}
          onChange={(e) => setSuccessCondition(e.target.value)}
          maxLength={300}
          rows={2}
          className={fieldClass}
          required
        />
      </label>
      <label className="flex flex-col gap-1.5 text-base font-semibold text-ink">
        Time target (optional)
        <input
          value={timeTarget}
          onChange={(e) => setTimeTarget(e.target.value)}
          maxLength={80}
          className={fieldClass}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-base font-semibold text-ink">
        Badge emoji
        <input
          value={badgeIcon}
          onChange={(e) => setBadgeIcon(e.target.value)}
          className={fieldClass}
          placeholder="🎯"
        />
      </label>
      <button type="submit" disabled={busy} className={primaryButtonClass}>
        {busy ? "Saving…" : challenge ? "Save changes" : "Add challenge"}
      </button>
    </form>
  );
}
