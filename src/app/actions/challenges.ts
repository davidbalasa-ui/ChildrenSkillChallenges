"use server";

import { requireParentSession } from "@/lib/auth";
import { AppError, DbUnavailableError, friendlyDbMessage, withDb } from "@/lib/db";
import {
  countApprovedChallenges,
  ensureSchema,
  insertActivityEvent,
  loadBoardState,
} from "@/lib/schema";
import { canTransition, transitionLabel } from "@/lib/transitions";
import type { ActionResult, BoardState, ChallengeStatus } from "@/lib/types";
import { validateChallengeInput } from "@/lib/validation";

async function requireBoardParent(): Promise<
  | { ok: true; board: BoardState }
  | { ok: false; result: ActionResult<BoardState> }
> {
  await ensureSchema();
  const board = await loadBoardState();
  if (!board) {
    return {
      ok: false,
      result: { ok: false, error: "No household found.", code: "INVALID" },
    };
  }
  const auth = await requireParentSession(board.household.id);
  if (!auth.ok) {
    return {
      ok: false,
      result: { ok: false, error: auth.error, code: "UNAUTHORIZED" },
    };
  }
  return { ok: true, board };
}

export async function getBoardState(): Promise<ActionResult<BoardState | null>> {
  try {
    await ensureSchema();
    const board = await loadBoardState();
    return { ok: true, data: board };
  } catch (error) {
    if (error instanceof DbUnavailableError) {
      return { ok: false, error: friendlyDbMessage(), code: "DB" };
    }
    console.error("getBoardState failed");
    return { ok: false, error: friendlyDbMessage(), code: "DB" };
  }
}

export async function transitionChallenge(input: {
  challengeId: string;
  toStatus: ChallengeStatus;
}): Promise<ActionResult<BoardState>> {
  try {
    const gate = await requireBoardParent();
    if (!gate.ok) return gate.result;

    const { board } = gate;
    const challenge = board.challenges.find((c) => c.id === input.challengeId);
    if (!challenge) {
      return { ok: false, error: "Challenge not found.", code: "INVALID" };
    }

    if (!canTransition(challenge.status, input.toStatus)) {
      return {
        ok: false,
        error: `Can't change from ${challenge.status} to ${input.toStatus}. Refresh and try again.`,
        code: "CONFLICT",
      };
    }

    await withDb(async (sql) => {
      const updated = await sql`
        UPDATE challenge
        SET status = ${input.toStatus}, updated_at = now()
        WHERE id = ${input.challengeId}
          AND status = ${challenge.status}
        RETURNING id
      `;
      if (updated.length === 0) {
        throw new AppError(
          "This challenge was updated on another device. Refresh and try again.",
          "CONFLICT",
        );
      }

      if (input.toStatus === "Submitted") {
        await insertActivityEvent(sql, {
          childId: board.child.id,
          challengeId: challenge.id,
          type: "Challenge Submitted",
          title: `${challenge.title} submitted`,
          detail: "Waiting for parent approval.",
          tone: "neutral",
        });
      } else if (input.toStatus === "Approved") {
        await insertActivityEvent(sql, {
          childId: board.child.id,
          challengeId: challenge.id,
          type: "Challenge Approved",
          title: `${challenge.title} approved`,
          detail: "Great progress on the Ziggy quest!",
          tone: "positive",
        });
      } else if (input.toStatus === "Failed") {
        await insertActivityEvent(sql, {
          childId: board.child.id,
          challengeId: challenge.id,
          type: "Challenge Failed",
          title: `${challenge.title} needs a retry`,
          detail: "Ready when Avery is — try again soon.",
          tone: "attention",
        });
      }

      const approved = await countApprovedChallenges(
        sql,
        board.child.id,
        board.goal.id,
      );
      const wasComplete =
        board.approvedCount >= board.goal.required_approved_challenges;
      const nowComplete = approved >= board.goal.required_approved_challenges;

      if (nowComplete && !wasComplete) {
        await insertActivityEvent(sql, {
          childId: board.child.id,
          challengeId: null,
          type: "Quest Completed",
          title: "Quest Complete — Ziggy has been earned back!",
          detail: "All required skill challenges are approved.",
          tone: "positive",
        });
      }
    });

    const next = await loadBoardState();
    if (!next) {
      return { ok: false, error: friendlyDbMessage(), code: "DB" };
    }

    return {
      ok: true,
      data: next,
      message: transitionLabel(input.toStatus),
    };
  } catch (error) {
    if (error instanceof AppError) {
      return { ok: false, error: error.message, code: error.code };
    }
    if (error instanceof DbUnavailableError) {
      return { ok: false, error: friendlyDbMessage(), code: "DB" };
    }
    console.error("transitionChallenge failed");
    return { ok: false, error: friendlyDbMessage(), code: "DB" };
  }
}

export async function addChallenge(input: {
  title: string;
  category: string;
  description: string;
  successCondition: string;
  timeTarget?: string;
  badgeIcon?: string;
}): Promise<ActionResult<BoardState>> {
  try {
    const gate = await requireBoardParent();
    if (!gate.ok) return gate.result;
    const { board } = gate;

    const parsed = validateChallengeInput(input);
    if (!parsed.ok) return { ok: false, error: parsed.error, code: "INVALID" };

    await withDb(async (sql) => {
      const id = crypto.randomUUID();
      await sql`
        INSERT INTO challenge (
          id, child_id, goal_id, title, category, description,
          success_condition, time_target, status, badge_icon
        ) VALUES (
          ${id},
          ${board.child.id},
          ${board.goal.id},
          ${parsed.value.title},
          ${parsed.value.category},
          ${parsed.value.description},
          ${parsed.value.successCondition},
          ${parsed.value.timeTarget},
          ${"Available"},
          ${parsed.value.badgeIcon}
        )
      `;
    });

    const next = await loadBoardState();
    if (!next) return { ok: false, error: friendlyDbMessage(), code: "DB" };
    return { ok: true, data: next, message: "Challenge added." };
  } catch (error) {
    if (error instanceof DbUnavailableError) {
      return { ok: false, error: friendlyDbMessage(), code: "DB" };
    }
    console.error("addChallenge failed");
    return { ok: false, error: friendlyDbMessage(), code: "DB" };
  }
}

export async function updateChallenge(input: {
  challengeId: string;
  title: string;
  category: string;
  description: string;
  successCondition: string;
  timeTarget?: string;
  badgeIcon?: string;
}): Promise<ActionResult<BoardState>> {
  try {
    const gate = await requireBoardParent();
    if (!gate.ok) return gate.result;
    const { board } = gate;

    const existing = board.challenges.find((c) => c.id === input.challengeId);
    if (!existing) {
      return { ok: false, error: "Challenge not found.", code: "INVALID" };
    }

    const parsed = validateChallengeInput(input);
    if (!parsed.ok) return { ok: false, error: parsed.error, code: "INVALID" };

    await withDb(async (sql) => {
      await sql`
        UPDATE challenge SET
          title = ${parsed.value.title},
          category = ${parsed.value.category},
          description = ${parsed.value.description},
          success_condition = ${parsed.value.successCondition},
          time_target = ${parsed.value.timeTarget},
          badge_icon = ${parsed.value.badgeIcon},
          updated_at = now()
        WHERE id = ${input.challengeId}
      `;
    });

    const next = await loadBoardState();
    if (!next) return { ok: false, error: friendlyDbMessage(), code: "DB" };
    return { ok: true, data: next, message: "Challenge updated." };
  } catch (error) {
    if (error instanceof DbUnavailableError) {
      return { ok: false, error: friendlyDbMessage(), code: "DB" };
    }
    console.error("updateChallenge failed");
    return { ok: false, error: friendlyDbMessage(), code: "DB" };
  }
}
