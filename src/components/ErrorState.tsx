"use client";

import { primaryButtonClass } from "./ui";

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center px-4 text-center">
      <div className="rounded-3xl border border-card-border bg-card p-6 shadow-[var(--shadow)]">
        <h1 className="font-display text-2xl font-bold text-ink">Almost there</h1>
        <p className="mt-2 text-base text-ink-soft">{message}</p>
        <button type="button" onClick={onRetry} className={`${primaryButtonClass} mt-5`}>
          Try again
        </button>
      </div>
    </div>
  );
}

export function LoadingState({ label = "Loading family board…" }: { label?: string }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center px-4 text-center">
      <div className="animate-fade-up rounded-3xl border border-card-border bg-card px-6 py-8 shadow-[var(--shadow)]">
        <p className="font-display text-2xl font-semibold text-ink">Skill Challenges</p>
        <p className="mt-2 text-base text-ink-soft">{label}</p>
      </div>
    </div>
  );
}
