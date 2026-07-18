import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "parent_session";
const SESSION_TTL_MS = 30 * 60 * 1000;

type SessionPayload = {
  householdId: string;
  exp: number;
  iat: number;
};

function getSigningSecret(): string {
  const secret = process.env.HOUSEHOLD_SETUP_SECRET;
  if (!secret) {
    throw new Error("HOUSEHOLD_SETUP_SECRET is not configured");
  }
  return secret;
}

function sign(payloadB64: string): string {
  return createHmac("sha256", getSigningSecret()).update(payloadB64).digest("base64url");
}

function encodeSession(payload: SessionPayload): string {
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${payloadB64}.${sign(payloadB64)}`;
}

function decodeSession(token: string): SessionPayload | null {
  const [payloadB64, signature] = token.split(".");
  if (!payloadB64 || !signature) return null;

  try {
    const expected = sign(payloadB64);
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as SessionPayload;
    if (!payload.householdId || typeof payload.exp !== "number") return null;
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function createParentSession(householdId: string): Promise<void> {
  const now = Date.now();
  const token = encodeSession({
    householdId,
    iat: now,
    exp: now + SESSION_TTL_MS,
  });
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export async function clearParentSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

export async function getParentSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return decodeSession(token);
}

/** Validates session and refreshes inactivity window. */
export async function requireParentSession(
  householdId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await getParentSession();
  if (!session || session.householdId !== householdId) {
    return { ok: false, error: "Parent PIN required." };
  }
  await createParentSession(householdId);
  return { ok: true };
}

export async function isParentUnlocked(householdId: string): Promise<boolean> {
  const session = await getParentSession();
  return Boolean(session && session.householdId === householdId);
}

export function getSetupSecret(): string | null {
  return process.env.HOUSEHOLD_SETUP_SECRET ?? null;
}

export function verifySetupSecret(input: string): boolean {
  const expected = getSetupSecret();
  if (!expected) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  if (a.length !== b.length) {
    // Timing-safe length mismatch: compare against itself then fail
    timingSafeEqual(a, a);
    return false;
  }
  return timingSafeEqual(a, b);
}
