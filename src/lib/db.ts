import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let sql: NeonQueryFunction<false, false> | null = null;

export class DbUnavailableError extends Error {
  constructor(message = "Database unavailable") {
    super(message);
    this.name = "DbUnavailableError";
  }
}

export class AppError extends Error {
  code: "CONFLICT" | "INVALID";
  constructor(message: string, code: "CONFLICT" | "INVALID" = "INVALID") {
    super(message);
    this.name = "AppError";
    this.code = code;
  }
}

export function getSql(): NeonQueryFunction<false, false> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new DbUnavailableError("DATABASE_URL is not configured");
  }
  if (!sql) {
    sql = neon(url);
  }
  return sql;
}

export async function withDb<T>(fn: (db: NeonQueryFunction<false, false>) => Promise<T>): Promise<T> {
  try {
    const db = getSql();
    return await fn(db);
  } catch (error) {
    if (error instanceof DbUnavailableError || error instanceof AppError) {
      throw error;
    }
    console.error("Database error:", error instanceof Error ? error.message : "unknown");
    throw new DbUnavailableError("Can't reach the family data right now");
  }
}

export function friendlyDbMessage(): string {
  return "Can't reach the family data right now — try again";
}
