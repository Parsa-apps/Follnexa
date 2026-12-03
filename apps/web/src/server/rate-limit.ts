import { createHash } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { ApiError } from "./http";

function fingerprint(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 24);
}

/**
 * Durable fixed-window rate limiting shared by every server instance that uses
 * the same database. Keys are hashed so raw emails/IPs are not stored here.
 */
export function consumeRateLimit(
  db: DatabaseSync,
  scope: string,
  identifier: string,
  limit: number,
  windowSeconds: number,
): { remaining: number; retryAfter: number } {
  const windowStart = Math.floor(Date.now() / 1000 / windowSeconds) * windowSeconds;
  const key = `${scope}:${fingerprint(identifier)}`;
  db.prepare(
    `INSERT INTO rate_limits (key, window_start, count) VALUES (?, ?, 1)
     ON CONFLICT(key, window_start) DO UPDATE SET count = count + 1`,
  ).run(key, windowStart);
  const row = db.prepare("SELECT count FROM rate_limits WHERE key = ? AND window_start = ?").get(key, windowStart) as
    | { count: number }
    | undefined;
  const count = row?.count ?? 1;
  if (count > limit) {
    throw new ApiError(429, "rate_limited", "Too many attempts. Please wait and try again.", {
      retryAfter: String(windowStart + windowSeconds - Math.floor(Date.now() / 1000)),
    });
  }
  if (Math.random() < 0.01) {
    db.prepare("DELETE FROM rate_limits WHERE window_start < ?").run(windowStart - windowSeconds * 4);
  }
  return { remaining: Math.max(0, limit - count), retryAfter: windowSeconds };
}
