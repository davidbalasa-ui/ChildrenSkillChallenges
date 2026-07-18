"use server";

import { createParentSession, requireParentSession } from "@/lib/auth";
import { DbUnavailableError, friendlyDbMessage } from "@/lib/db";
import { hashPin } from "@/lib/pin";
import {
  ensureSchema,
  loadBoardState,
  updateFamilyName,
  updateParentPinHash,
} from "@/lib/schema";
import type { ActionResult, BoardState } from "@/lib/types";
import { isSixDigitPin, validateFamilyName } from "@/lib/validation";

export async function updateHouseholdSettings(input: {
  familyName: string;
  newPin?: string;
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

    const family = validateFamilyName(input.familyName);
    if (!family.ok) return { ok: false, error: family.error, code: "INVALID" };

    const newPin = input.newPin?.trim() ?? "";
    if (newPin) {
      if (!isSixDigitPin(newPin)) {
        return {
          ok: false,
          error: "Parent PIN must be exactly 6 digits.",
          code: "INVALID",
        };
      }
      await updateParentPinHash(board.household.id, hashPin(newPin));
      await createParentSession(board.household.id);
    }

    await updateFamilyName(board.household.id, family.value);

    const next = await loadBoardState();
    if (!next) return { ok: false, error: friendlyDbMessage(), code: "DB" };
    return { ok: true, data: next, message: "Settings saved." };
  } catch (error) {
    if (error instanceof DbUnavailableError) {
      return { ok: false, error: friendlyDbMessage(), code: "DB" };
    }
    console.error("updateHouseholdSettings failed");
    return { ok: false, error: friendlyDbMessage(), code: "DB" };
  }
}
