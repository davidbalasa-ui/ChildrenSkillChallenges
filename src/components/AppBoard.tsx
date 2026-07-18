"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { lockParent } from "@/app/actions/auth";
import { getBoardState, transitionChallenge } from "@/app/actions/challenges";
import type { BoardState, Challenge, ChallengeStatus } from "@/lib/types";
import { ActivityFeed } from "./ActivityFeed";
import { BehaviorNoteSection } from "./BehaviorNoteSection";
import { ChallengeCard } from "./ChallengeCard";
import { ChallengeFormSheet } from "./ChallengeForm";
import { ConfirmSheet } from "./ConfirmSheet";
import { ErrorState, LoadingState } from "./ErrorState";
import { FilterChips, type ChallengeFilter } from "./FilterChips";
import { Header } from "./Header";
import { HeroGoalCard } from "./HeroGoalCard";
import { PinGate } from "./PinGate";
import { SettingsSheet } from "./SettingsSheet";
import { SetupScreen } from "./SetupScreen";
import { ToastStack, type ToastMessage } from "./Toast";
import { secondaryButtonClass } from "./ui";

type PendingAction = {
  challengeId: string;
  toStatus: ChallengeStatus;
};

export function AppBoard({
  initialBoard,
  initialNeedsSetup,
  initialError,
}: {
  initialBoard: BoardState | null;
  initialNeedsSetup: boolean;
  initialError: string | null;
}) {
  const [board, setBoard] = useState<BoardState | null>(initialBoard);
  const [needsSetup, setNeedsSetup] = useState(initialNeedsSetup);
  const [error, setError] = useState<string | null>(initialError);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<ChallengeFilter>("All");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pinOpen, setPinOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [challengeFormOpen, setChallengeFormOpen] = useState(false);
  const [editingChallenge, setEditingChallenge] = useState<Challenge | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<PendingAction | null>(null);
  const [pendingResume, setPendingResume] = useState<PendingAction | null>(null);
  const [unlockGeneration, setUnlockGeneration] = useState(0);
  const [actionBusy, setActionBusy] = useState(false);
  const [, startTransition] = useTransition();
  const visibleRef = useRef(true);

  const pushToast = useCallback(
    (text: string, tone: "success" | "error" | "info" = "info") => {
      setToasts((prev) => [
        ...prev,
        { id: `${Date.now()}-${Math.random()}`, text, tone },
      ]);
    },
    [],
  );

  const refresh = useCallback(async (opts?: { quiet?: boolean }) => {
    if (!opts?.quiet) setLoading(true);
    try {
      const result = await getBoardState();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setError(null);
      if (result.data) {
        setBoard(result.data);
        setNeedsSetup(false);
      } else {
        setBoard(null);
        setNeedsSetup(true);
      }
    } finally {
      if (!opts?.quiet) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      visibleRef.current = document.visibilityState === "visible";
      if (visibleRef.current) {
        void refresh({ quiet: true });
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    const id = window.setInterval(() => {
      if (document.hidden || !visibleRef.current) return;
      void refresh({ quiet: true });
    }, 15000);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(id);
    };
  }, [refresh]);

  async function runTransition(action: PendingAction) {
    setActionBusy(true);
    try {
      const result = await transitionChallenge(action);
      if (!result.ok) {
        if (result.code === "UNAUTHORIZED") {
          setPendingResume(action);
          setPinOpen(true);
          pushToast(result.error, "error");
          return;
        }
        pushToast(result.error, "error");
        await refresh({ quiet: true });
        return;
      }
      setBoard(result.data);
      pushToast(result.message ?? "Updated", "success");
    } finally {
      setActionBusy(false);
    }
  }

  function handleChallengeAction(
    challenge: Challenge,
    toStatus: ChallengeStatus,
    needsConfirm?: boolean,
  ) {
    if (!board?.parentUnlocked) {
      setPinOpen(true);
      return;
    }
    const action = { challengeId: challenge.id, toStatus };
    if (needsConfirm) {
      setConfirmTarget(action);
      setConfirmOpen(true);
      return;
    }
    void runTransition(action);
  }

  async function handleLock() {
    setActionBusy(true);
    try {
      const result = await lockParent();
      if (!result.ok) {
        pushToast(result.error, "error");
        return;
      }
      pushToast(result.message ?? "Locked", "info");
      await refresh({ quiet: true });
    } finally {
      setActionBusy(false);
    }
  }

  if (loading && !board && !needsSetup) {
    return <LoadingState />;
  }

  if (error && !board && !needsSetup) {
    return (
      <>
        <ErrorState message={error} onRetry={() => void refresh()} />
        <ToastStack
          toasts={toasts}
          onDismiss={(id) => setToasts((t) => t.filter((x) => x.id !== id))}
        />
      </>
    );
  }

  if (needsSetup || !board) {
    return (
      <>
        <SetupScreen
          onComplete={() => {
            startTransition(() => {
              void refresh();
            });
          }}
          onToast={pushToast}
        />
        <ToastStack
          toasts={toasts}
          onDismiss={(id) => setToasts((t) => t.filter((x) => x.id !== id))}
        />
      </>
    );
  }

  const filtered =
    filter === "All"
      ? board.challenges
      : board.challenges.filter((c) => c.category === filter);

  return (
    <>
      <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col">
        <Header
          parentUnlocked={board.parentUnlocked}
          onUnlockClick={() => setPinOpen(true)}
          onLock={() => void handleLock()}
          busy={actionBusy}
        />

        <main
          className="flex flex-1 flex-col gap-6 px-4 py-5"
          style={{ paddingBottom: "calc(1.5rem + var(--safe-bottom))" }}
        >
          {error ? (
            <div className="rounded-2xl border border-attention/40 bg-[#f8ebe4] px-4 py-3 text-base text-attention">
              {error}{" "}
              <button
                type="button"
                className="ml-2 font-semibold underline"
                onClick={() => void refresh()}
              >
                Retry
              </button>
            </div>
          ) : null}

          <HeroGoalCard board={board} />

          <section className="animate-fade-up" style={{ animationDelay: "80ms" }}>
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Current Challenges
                </h2>
                <p className="text-base text-ink-soft">
                  {board.household.family_name} household
                </p>
              </div>
              {board.parentUnlocked ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingChallenge(null);
                      setChallengeFormOpen(true);
                    }}
                    className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-forest px-4 text-base font-semibold text-white"
                  >
                    Add Challenge
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    className={secondaryButtonClass.replace("w-full", "w-auto")}
                  >
                    Settings
                  </button>
                </div>
              ) : null}
            </div>

            <FilterChips value={filter} onChange={setFilter} />

            <div className="mt-4 flex flex-col gap-4">
              {filtered.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-card-border bg-card/70 px-4 py-8 text-center">
                  <p className="font-display text-lg font-semibold text-ink">
                    No challenges in this filter
                  </p>
                  <p className="mt-1 text-base text-ink-soft">
                    Try All, or add a new skill challenge in parent mode.
                  </p>
                </div>
              ) : (
                filtered.map((challenge) => (
                  <ChallengeCard
                    key={challenge.id}
                    challenge={challenge}
                    parentUnlocked={board.parentUnlocked}
                    busy={actionBusy}
                    onAction={(toStatus, needsConfirm) =>
                      handleChallengeAction(challenge, toStatus, needsConfirm)
                    }
                    onEdit={() => {
                      setEditingChallenge(challenge);
                      setChallengeFormOpen(true);
                    }}
                  />
                ))
              )}
            </div>
          </section>

          <section className="animate-fade-up" style={{ animationDelay: "140ms" }}>
            <h2 className="mb-3 font-display text-2xl font-semibold text-ink">
              Recent Activity
            </h2>
            <ActivityFeed events={board.activity} />
          </section>

          <BehaviorNoteSection
            parentUnlocked={board.parentUnlocked}
            unlockGeneration={unlockGeneration}
            onSaved={setBoard}
            onUnauthorized={() => {
              setPinOpen(true);
            }}
            onToast={pushToast}
            onRequestUnlock={() => setPinOpen(true)}
          />
        </main>
      </div>

      <PinGate
        open={pinOpen}
        onClose={() => setPinOpen(false)}
        onUnlocked={async () => {
          await refresh({ quiet: true });
          setUnlockGeneration((n) => n + 1);
          if (pendingResume) {
            const action = pendingResume;
            setPendingResume(null);
            await runTransition(action);
          }
        }}
        onToast={pushToast}
      />

      <ChallengeFormSheet
        open={challengeFormOpen}
        challenge={editingChallenge}
        unlockGeneration={unlockGeneration}
        onClose={() => setChallengeFormOpen(false)}
        onSaved={setBoard}
        onUnauthorized={() => setPinOpen(true)}
        onToast={pushToast}
      />

      <SettingsSheet
        open={settingsOpen}
        board={board}
        unlockGeneration={unlockGeneration}
        onClose={() => setSettingsOpen(false)}
        onSaved={setBoard}
        onUnauthorized={() => setPinOpen(true)}
        onToast={pushToast}
      />

      <ConfirmSheet
        open={confirmOpen}
        title="Mark for retry?"
        message="This challenge is already approved. Moving it to Needs Retry will lower quest progress until it is approved again."
        confirmLabel="Yes, needs retry"
        busy={actionBusy}
        onClose={() => {
          setConfirmOpen(false);
          setConfirmTarget(null);
        }}
        onConfirm={() => {
          if (!confirmTarget) return;
          const action = confirmTarget;
          setConfirmOpen(false);
          setConfirmTarget(null);
          void runTransition(action);
        }}
      />

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((t) => t.filter((x) => x.id !== id))}
      />
    </>
  );
}
