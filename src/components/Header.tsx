"use client";

export function Header({
  parentUnlocked,
  onUnlockClick,
  onLock,
  busy,
}: {
  parentUnlocked: boolean;
  onUnlockClick: () => void;
  onLock: () => void;
  busy?: boolean;
}) {
  return (
    <header
      className="sticky top-0 z-40 border-b border-card-border/80 bg-[rgba(243,235,224,0.92)] backdrop-blur-md"
      style={{ paddingTop: "var(--safe-top)" }}
    >
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
        <div>
          <p className="font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            Skill Challenges
          </p>
        </div>
        <div className="shrink-0">
          {parentUnlocked ? (
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-forest sm:text-base">
                Parent Mode 🔓
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={onLock}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl bg-ink px-3 text-sm font-semibold text-[#f7f0e6] disabled:opacity-60"
              >
                Lock
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onUnlockClick}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-card-border bg-card px-3 text-sm font-semibold text-ink-soft"
            >
              Locked 🔒
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
