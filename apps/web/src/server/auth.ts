import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { cookies, headers } from "next/headers";
import type { Role, UserStatus } from "@follnexa/core";
import { ApiError } from "./http";
import { newId, nowIso } from "./util";

export const SESSION_COOKIE = "follnexa_session";
const SESSION_DAYS = 30;

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: UserStatus;
  avatarUrl: string | null;
  bio: string | null;
  city: string | null;
  pointsBalance: number;
  referralCode: string;
  emailVerified: boolean;
  createdAt: string;
  sessionId: string;
}

interface UserRow {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: UserStatus;
  avatar_url: string | null;
  bio: string | null;
  city: string | null;
  points_balance: number;
  referral_code: string;
  email_verified_at: string | null;
  created_at: string;
  session_id: string;
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function randomToken(): string {
  return randomBytes(32).toString("base64url");
}

export function publicUser(user: AuthUser) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    city: user.city,
    pointsBalance: user.pointsBalance,
    referralCode: user.referralCode,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
  };
}

export function createSession(
  db: DatabaseSync,
  userId: string,
  meta: { ip?: string; userAgent?: string },
): { token: string; expiresAt: string; sessionId: string } {
  const token = randomToken();
  const sessionId = newId();
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_DAYS * 24 * 3600_000);
  const active = db
    .prepare("SELECT id FROM sessions WHERE user_id = ? AND revoked_at IS NULL AND expires_at > ? ORDER BY created_at DESC")
    .all(userId, now.toISOString()) as { id: string }[];
  for (const extra of active.slice(9)) {
    db.prepare("UPDATE sessions SET revoked_at = ? WHERE id = ?").run(nowIso(), extra.id);
  }
  db.prepare(
    `INSERT INTO sessions (id, user_id, token_hash, expires_at, ip, user_agent, created_at, last_seen_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    sessionId,
    userId,
    sha256(token),
    expires.toISOString(),
    meta.ip ?? null,
    meta.userAgent?.slice(0, 400) ?? null,
    now.toISOString(),
    now.toISOString(),
  );
  return { token, expiresAt: expires.toISOString(), sessionId };
}

export async function setSessionCookie(token: string): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 3600,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export function userForToken(db: DatabaseSync, token: string): AuthUser | null {
  if (!token || token.length < 20 || token.length > 200) return null;
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.name, u.role, u.status, u.avatar_url, u.bio, u.city,
              u.points_balance, u.referral_code, u.email_verified_at, u.created_at, s.id AS session_id
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ?`,
    )
    .get(sha256(token), nowIso()) as UserRow | undefined;
  if (!row || row.status !== "active") return null;
  const touch = db.prepare("SELECT last_seen_at FROM sessions WHERE id = ?").get(row.session_id) as
    | { last_seen_at: string }
    | undefined;
  if (!touch || Date.now() - new Date(touch.last_seen_at).getTime() > 5 * 60_000) {
    db.prepare("UPDATE sessions SET last_seen_at = ? WHERE id = ?").run(nowIso(), row.session_id);
  }
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    status: row.status,
    avatarUrl: row.avatar_url,
    bio: row.bio,
    city: row.city,
    pointsBalance: row.points_balance,
    referralCode: row.referral_code,
    emailVerified: Boolean(row.email_verified_at),
    createdAt: row.created_at,
    sessionId: row.session_id,
  };
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const jar = await cookies();
  let token = jar.get(SESSION_COOKIE)?.value;
  if (!token) {
    const headerBag = await headers();
    const authorization = headerBag.get("authorization");
    if (authorization?.startsWith("Bearer ")) token = authorization.slice(7).trim();
  }
  if (!token) return null;
  const { getDb } = await import("./db");
  return userForToken(getDb(), token);
}

export async function requireUser(): Promise<AuthUser> {
  const user = await getSessionUser();
  if (!user) throw new ApiError(401, "auth_required", "Please sign in to continue.");
  return user;
}

export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireUser();
  if (user.role !== "admin") {
    throw new ApiError(403, "admin_required", "Administrator access is required.");
  }
  return user;
}

export function revokeSession(db: DatabaseSync, userId: string, sessionId: string): boolean {
  const row = db.prepare("SELECT id FROM sessions WHERE id = ? AND user_id = ?").get(sessionId, userId);
  if (!row) return false;
  db.prepare("UPDATE sessions SET revoked_at = ? WHERE id = ?").run(nowIso(), sessionId);
  return true;
}

export function revokeAllOtherSessions(db: DatabaseSync, userId: string, keepSessionId: string): number {
  const result = db
    .prepare("UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND id <> ? AND revoked_at IS NULL")
    .run(nowIso(), userId, keepSessionId);
  return Number(result.changes);
}

export function listSessions(db: DatabaseSync, userId: string) {
  return db
    .prepare(
      `SELECT id, ip, user_agent, created_at, last_seen_at, expires_at
       FROM sessions WHERE user_id = ? AND revoked_at IS NULL AND expires_at > ?
       ORDER BY last_seen_at DESC`,
    )
    .all(userId, nowIso()) as {
    id: string;
    ip: string | null;
    user_agent: string | null;
    created_at: string;
    last_seen_at: string;
    expires_at: string;
  }[];
}

export function createEmailToken(
  db: DatabaseSync,
  userId: string,
  kind: "verify" | "reset",
  ttlMinutes: number,
): string {
  const raw = randomToken();
  db.prepare(
    `INSERT INTO email_tokens (id, user_id, token_hash, kind, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(newId(), userId, sha256(raw), kind, new Date(Date.now() + ttlMinutes * 60_000).toISOString(), nowIso());
  return raw;
}

export function consumeEmailToken(db: DatabaseSync, raw: string, kind: "verify" | "reset"): string | null {
  if (raw.length < 20 || raw.length > 200) return null;
  const now = nowIso();
  const row = db
    .prepare(
      `SELECT id, user_id FROM email_tokens
       WHERE token_hash = ? AND kind = ? AND used_at IS NULL AND expires_at > ?`,
    )
    .get(sha256(raw), kind, now) as { id: string; user_id: string } | undefined;
  if (!row) return null;
  const result = db.prepare("UPDATE email_tokens SET used_at = ? WHERE id = ? AND used_at IS NULL").run(now, row.id);
  if (Number(result.changes) !== 1) return null;
  return row.user_id;
}

export function appUrl(): string {
  return (process.env.FOLLNEXA_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
