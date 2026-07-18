"use server";

import { headers } from "next/headers";
import {
  clearParentSession,
  createParentSession,
  verifySetupSecret,
} from "@/lib/auth";
import { AppError, friendlyDbMessage, DbUnavailableError } from "@/lib/db";
import { verifyPin } from "@/lib/pin";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";
import {
  createHouseholdSeed,
  ensureSchema,
  getHouseholdPinHash,
  householdExists,
} from "@/lib/schema";
import type { ActionResult } from "@/lib/types";
import { isSixDigitPin, validateFamilyName } from "@/lib/validation";

async function clientKey(prefix: string): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || h.get("x-real-ip") || "unknown";
  return `${prefix}:${ip}`;
}

export async function setupHousehold(input: {
  secret: string;
  pin: string;
  familyName: string;
}): Promise<ActionResult<{ householdId: string }>> {
  try {
    await ensureSchema();

    if (await householdExists()) {
      return { ok: false, error: "Household already set up.", code: "CONFLICT" };
    }

    const key = await clientKey("setup");
    const limit = checkRateLimit(key);
    if (!limit.allowed) {
      return {
        ok: false,
        error: "Too many attempts. Please wait and try again.",
        code: "RATE_LIMIT",
      };
    }

    const family = validateFamilyName(input.familyName);
    if (!family.ok) return { ok: false, error: family.error, code: "INVALID" };
    if (!isSixDigitPin(input.pin)) {
      return { ok: false, error: "Parent PIN must be exactly 6 digits.", code: "INVALID" };
    }

    if (!verifySetupSecret(input.secret)) {
      return {
        ok: false,
        error: "Setup could not be completed. Check your details and try again.",
        code: "INVALID",
      };
    }

    const { householdId } = await createHouseholdSeed({
      familyName: family.value,
      pin: input.pin,
    });
    resetRateLimit(key);
    await createParentSession(householdId);

    return {
      ok: true,
      data: { householdId },
      message: "Household ready — Avery’s Ziggy quest has begun!",
    };
  } catch (error) {
    if (error instanceof AppError) {
      return { ok: false, error: "Household already set up.", code: "CONFLICT" };
    }
    if (error instanceof DbUnavailableError) {
      return { ok: false, error: friendlyDbMessage(), code: "DB" };
    }
    console.error("setupHousehold failed");
    return { ok: false, error: friendlyDbMessage(), code: "DB" };
  }
}

export async function unlockParent(pin: string): Promise<ActionResult> {
  try {
    await ensureSchema();
    const key = await clientKey("pin");
    const limit = checkRateLimit(key);
    if (!limit.allowed) {
      return {
        ok: false,
        error: "Too many attempts. Please wait and try again.",
        code: "RATE_LIMIT",
      };
    }

    if (!isSixDigitPin(pin)) {
      return {
        ok: false,
        error: "Could not unlock. Check your details and try again.",
        code: "INVALID",
      };
    }

    const household = await getHouseholdPinHash();
    if (!household) {
      return { ok: false, error: "No household found. Complete setup first.", code: "INVALID" };
    }

    if (!verifyPin(pin, household.parent_pin_hash)) {
      return {
        ok: false,
        error: "Could not unlock. Check your details and try again.",
        code: "INVALID",
      };
    }

    resetRateLimit(key);
    await createParentSession(household.id);
    return { ok: true, data: undefined, message: "Parent mode unlocked." };
  } catch (error) {
    if (error instanceof DbUnavailableError) {
      return { ok: false, error: friendlyDbMessage(), code: "DB" };
    }
    console.error("unlockParent failed");
    return { ok: false, error: friendlyDbMessage(), code: "DB" };
  }
}

export async function lockParent(): Promise<ActionResult> {
  try {
    await clearParentSession();
    return { ok: true, data: undefined, message: "Locked." };
  } catch {
    return { ok: false, error: "Could not lock session.", code: "INVALID" };
  }
}
