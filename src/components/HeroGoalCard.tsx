"use client";

import type { BoardState } from "@/lib/types";

export function HeroGoalCard({ board }: { board: BoardState }) {
  const { child, goal, approvedCount, questComplete, challenges } = board;
  const required = goal.required_approved_challenges;
  const approvedBadges = challenges
    .filter((c) => c.status === "Approved")
    .map((c) => c.badge_icon);

  return (
    <section
      className={`animate-fade-up rounded-3xl border border-card-border bg-card p-5 shadow-[var(--shadow)] ${
        questComplete ? "animate-celebrate ring-2 ring-gold" : ""
      }`}
    >
      <div className="mb-3 flex items-center gap-3">
        <div
          className="flex h-14 w-14 items-center justify-center rounded-2xl bg-parchment-deep text-3xl"
          aria-hidden
        >
          {child.avatar_emoji}
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.08em] text-ink-soft">
            {child.name}&apos;s Quest
          </p>
          {questComplete ? (
            <h1 className="font-display text-2xl font-bold leading-tight text-forest sm:text-3xl">
              Quest Complete — Ziggy has been earned back!
            </h1>
          ) : (
            <h1 className="font-display text-2xl font-bold leading-tight text-ink sm:text-3xl">
              Earn {goal.item_name} Back
            </h1>
          )}
        </div>
      </div>

      <p className="mb-4 text-base text-ink-soft">
        {approvedCount} of {required} challenges approved
      </p>

      <div className="grid grid-cols-3 gap-2" aria-label="Challenge progress">
        {Array.from({ length: required }).map((_, index) => {
          const filled = index < approvedCount;
          const badge = approvedBadges[index];
          return (
            <div
              key={`slot-${index}`}
              className={`flex min-h-14 flex-col items-center justify-center rounded-2xl border px-2 py-2 text-center ${
                filled
                  ? "border-forest bg-forest text-white animate-progress-fill"
                  : "border-card-border bg-parchment text-ink-soft"
              }`}
            >
              <span className="text-xl" aria-hidden>
                {filled ? badge || "★" : "○"}
              </span>
              <span className="mt-1 text-xs font-semibold">
                {filled ? "Approved" : `Slot ${index + 1}`}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
