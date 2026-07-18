"use server";

import { requireParentSession } from "@/lib/auth";
import { DbUnavailableError, friendlyDbMessage, withDb } from "@/lib/db";
import { ensureSchema, insertActivityEvent, loadBoardState } from "@/lib/schema";
import type { ActionResult, ActivityTone, BoardState } from "@/lib/types";
import { validateBehaviorNote } from "@/lib/validation";

const ATTENTION_OPTIONS = new Set([
  "Unsafe throwing",
  "Took an item without permission",
]);

export async function addBehaviorNote(input: {
  option: string;
  note?: string;
}): Promise<ActionResult<BoardState>> {
  try {
    await ensureSchema();
    const board = await loadBoardState();
    if (!board) {
      return { ok: false, error: "No household found.", code: "INVALID" };
    }

    const auth = await requireParentSession(board.household.id);
    if (!auth.ok) {
      return { ok: false, error: auth.error, code: "UNAUTHORIZED" };
    }

    const parsed = validateBehaviorNote(input);
    if (!parsed.ok) return { ok: false, error: parsed.error, code: "INVALID" };

    const tone: ActivityTone = ATTENTION_OPTIONS.has(parsed.value.option)
      ? "attention"
      : "neutral";

    await withDb(async (sql) => {
      await insertActivityEvent(sql, {
        childId: board.child.id,
        challengeId: null,
        type: "Behavior Note",
        title: parsed.value.option,
        detail: parsed.value.note,
        tone,
      });
    });

    const next = await loadBoardState();
    if (!next) return { ok: false, error: friendlyDbMessage(), code: "DB" };
    return { ok: true, data: next, message: "Behavior note saved." };
  } catch (error) {
    if (error instanceof DbUnavailableError) {
      return { ok: false, error: friendlyDbMessage(), code: "DB" };
    }
    console.error("addBehaviorNote failed");
    return { ok: false, error: friendlyDbMessage(), code: "DB" };
  }
}
