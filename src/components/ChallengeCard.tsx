"use client";

import type { Challenge, ChallengeStatus } from "@/lib/types";

const STATUS_STYLES: Record<ChallengeStatus, string> = {
  Available: "bg-parchment-deep text-ink",
  Submitted: "bg-[#e8d9a8] text-ink",
  Approved: "bg-forest text-white",
  Failed: "bg-[#f0d8cc] text-attention",
};

export function ChallengeCard({
  challenge,
  parentUnlocked,
  busy,
  onAction,
  onEdit,
}: {
  challenge: Challenge;
  parentUnlocked: boolean;
  busy?: boolean;
  onAction: (toStatus: ChallengeStatus, needsConfirm?: boolean) => void;
  onEdit: () => void;
}) {
  return (
    <article
      className={`rounded-3xl border bg-card p-4 shadow-[var(--shadow)] ${
        challenge.status === "Approved"
          ? "border-forest/40 ring-1 ring-forest/20"
          : "border-card-border"
      }`}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-ink-soft">{challenge.category}</p>
          <h3 className="font-display text-xl font-semibold text-ink">
            <span className="mr-2" aria-hidden>
              {challenge.badge_icon}
            </span>
            {challenge.title}
          </h3>
        </div>
        <span
          className={`shrink-0 rounded-xl px-3 py-2 text-sm font-bold ${STATUS_STYLES[challenge.status]}`}
        >
          {challenge.status}
        </span>
      </div>

      {challenge.description ? (
        <p className="mb-2 text-base leading-relaxed text-ink-soft">
          {challenge.description}
        </p>
      ) : null}

      <p className="mb-1 text-base text-ink">
        <span className="font-semibold">Success: </span>
        {challenge.success_condition}
      </p>
      {challenge.time_target ? (
        <p className="mb-4 text-base text-ink-soft">
          <span className="font-semibold text-ink">Time: </span>
          {challenge.time_target}
        </p>
      ) : (
        <div className="mb-4" />
      )}

      {parentUnlocked ? (
        <div className="flex flex-col gap-2">
          {challenge.status === "Available" ? (
            <ActionButton
              disabled={busy}
              onClick={() => onAction("Submitted")}
              label="Mark Submitted"
              primary
            />
          ) : null}
          {challenge.status === "Submitted" ? (
            <>
              <ActionButton
                disabled={busy}
                onClick={() => onAction("Approved")}
                label="Approve"
                primary
              />
              <ActionButton
                disabled={busy}
                onClick={() => onAction("Failed")}
                label="Needs Retry"
              />
            </>
          ) : null}
          {challenge.status === "Failed" ? (
            <ActionButton
              disabled={busy}
              onClick={() => onAction("Available")}
              label="Try Again"
              primary
            />
          ) : null}
          {challenge.status === "Approved" ? (
            <ActionButton
              disabled={busy}
              onClick={() => onAction("Failed", true)}
              label="Needs Retry"
            />
          ) : null}
          <ActionButton disabled={busy} onClick={onEdit} label="Edit challenge" />
        </div>
      ) : null}
    </article>
  );
}

function ActionButton({
  label,
  onClick,
  primary,
  disabled,
}: {
  label: string;
  onClick: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex min-h-11 w-full items-center justify-center rounded-2xl px-4 text-base font-semibold disabled:opacity-60 ${
        primary
          ? "bg-ink text-[#f7f0e6]"
          : "border border-card-border bg-parchment text-ink"
      }`}
    >
      {label}
    </button>
  );
}
