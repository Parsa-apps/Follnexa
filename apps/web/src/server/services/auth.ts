import type { DatabaseSync } from "node:sqlite";
import bcrypt from "bcryptjs";
import {
  generateReferralCode,
  normalizeReferralCode,
  type RegisterInput,
} from "@follnexa/core";
import { ApiError } from "../http";
import { appUrl, createEmailToken, createSession, randomToken, userForToken } from "../auth";
import { applyPoints } from "../points";
import { audit, securityEvent } from "../audit";
import { sendTransactionalEmail } from "../email";
import { createPendingReferral, findReferrer, releaseReferral } from "../referrals";
import { notify } from "../notify";
import { newId, nowIso, transaction } from "../util";

export interface RequestMeta {
  ip: string;
  userAgent?: string;
}

function uniqueReferralCode(db: DatabaseSync): string {
  for (let i = 0; i < 20; i += 1) {
    const code = generateReferralCode(() => Math.random());
    const exists = db.prepare("SELECT 1 FROM users WHERE referral_code = ?").get(code);
    if (!exists) return code;
  }
  return `F${Date.now().toString(36).toUpperCase().slice(-7)}`;
}

function setting(db: DatabaseSync, key: string, fallback: string): string {
  const row = db.prepare("SELECT value FROM settings WHERE key = ?").get(key) as { value: string } | undefined;
  return row?.value ?? fallback;
}

export async function registerUser(db: DatabaseSync, input: RegisterInput, meta: RequestMeta) {
  if (setting(db, "registration_open", "true") !== "true") {
    throw new ApiError(403, "registration_closed", "Registration is temporarily closed.");
  }
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(input.email);
  if (existing) throw new ApiError(409, "email_taken", "An account with this email already exists.");

  let referrer: ReturnType<typeof findReferrer> = undefined;
  if (input.referralCode) {
    referrer = findReferrer(db, input.referralCode);
    if (!referrer) throw new ApiError(422, "invalid_referral", "This invite code is not valid.");
    if (referrer.status !== "active") throw new ApiError(422, "invalid_referral", "This invite code is not active.");
  }

  const passwordHash = await bcrypt.hash(input.password, 11);
  const userId = newId();
  const referralCode = uniqueReferralCode(db);
  const timestamp = nowIso();

  transaction(db, () => {
    db.prepare(
      `INSERT INTO users
        (id, email, password_hash, name, role, status, points_balance, referral_code, signup_ip, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'member', 'active', 0, ?, ?, ?, ?)`,
    ).run(userId, input.email, passwordHash, input.name, referralCode, meta.ip, timestamp, timestamp);
    db.prepare("INSERT INTO notification_preferences (user_id) VALUES (?)").run(userId);
    applyPoints(db, {
      userId,
      amount: 25,
      type: "signup_bonus",
      description: "Welcome bonus",
      idempotencyKey: `signup:${userId}`,
      createdBy: userId,
    });
    if (referrer) {
      createPendingReferral(db, referrer.id, userId, input.referralCode ?? "", meta.ip);
    }
    audit(db, {
      actorId: userId,
      action: "auth.register",
      entity: "user",
      entityId: userId,
      ip: meta.ip,
      metadata: { referred: Boolean(referrer) },
    });
  });

  const verifyToken = createEmailToken(db, userId, "verify", 24 * 60);
  const link = `${appUrl()}/verify-email?token=${encodeURIComponent(verifyToken)}`;
  const mail = await sendTransactionalEmail({
    db,
    userId,
    to: input.email,
    kind: "verify",
    subject: "Verify your Follnexa email",
    text: "Welcome to Follnexa. Confirm your email address to unlock referral rewards.",
    link,
  });

  const session = createSession(db, userId, meta);
  const user = userForToken(db, session.token)!;
  notify(db, userId, {
    type: "account",
    title: "Welcome to Follnexa",
    body: "Your 25-point welcome bonus is ready. Start with a content audit or explore the marketplace.",
    href: "/marketplace",
  });
  return {
    user,
    token: session.token,
    verification: {
      sent: mail.delivered,
      developmentLink: process.env.NODE_ENV === "production" ? undefined : mail.developmentLink,
    },
  };
}

export async function loginUser(
  db: DatabaseSync,
  input: { email: string; password: string },
  meta: RequestMeta,
) {
  const row = db
    .prepare("SELECT id, password_hash, status FROM users WHERE email = ?")
    .get(input.email) as { id: string; password_hash: string; status: string } | undefined;
  if (!row) {
    securityEvent(db, { type: "login_failed_unknown_email", severity: "low", ip: meta.ip, userAgent: meta.userAgent });
    throw new ApiError(401, "invalid_credentials", "Email or password is incorrect.");
  }
  if (row.status !== "active") {
    securityEvent(db, { userId: row.id, type: "login_blocked_suspended", severity: "medium", ip: meta.ip });
    throw new ApiError(403, "account_unavailable", "This account is not available. Contact support.");
  }
  const valid = await bcrypt.compare(input.password, row.password_hash);
  if (!valid) {
    securityEvent(db, {
      userId: row.id,
      type: "login_failed_password",
      severity: "medium",
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    throw new ApiError(401, "invalid_credentials", "Email or password is incorrect.");
  }
  const session = createSession(db, row.id, meta);
  db.prepare("UPDATE users SET last_login_at = ? WHERE id = ?").run(nowIso(), row.id);
  audit(db, { actorId: row.id, action: "auth.login", entity: "session", entityId: session.sessionId, ip: meta.ip });
  return { user: userForToken(db, session.token)!, token: session.token };
}

export async function requestPasswordReset(db: DatabaseSync, emailAddress: string, meta: RequestMeta) {
  const row = db.prepare("SELECT id, email, status FROM users WHERE email = ?").get(emailAddress) as
    | { id: string; email: string; status: string }
    | undefined;
  if (!row || row.status !== "active") {
    // Same response and timing class for unknown accounts to prevent enumeration.
    await bcrypt.hash(randomToken(), 8);
    return { sent: true, developmentLink: undefined as string | undefined };
  }
  const token = createEmailToken(db, row.id, "reset", 60);
  const link = `${appUrl()}/reset-password?token=${encodeURIComponent(token)}`;
  const mail = await sendTransactionalEmail({
    db,
    userId: row.id,
    to: row.email,
    kind: "reset",
    subject: "Reset your Follnexa password",
    text: "Use this link within 60 minutes to choose a new password. If you did not request this, ignore it.",
    link,
  });
  securityEvent(db, { userId: row.id, type: "password_reset_requested", severity: "low", ip: meta.ip });
  return {
    sent: mail.delivered,
    developmentLink: process.env.NODE_ENV === "production" ? undefined : mail.developmentLink,
  };
}

export async function resetPassword(
  db: DatabaseSync,
  input: { token: string; password: string },
  meta: RequestMeta,
) {
  const { consumeEmailToken } = await import("../auth");
  const userId = consumeEmailToken(db, input.token, "reset");
  if (!userId) throw new ApiError(400, "invalid_token", "This reset link is invalid or has expired.");
  const hash = await bcrypt.hash(input.password, 11);
  transaction(db, () => {
    db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(hash, nowIso(), userId);
    db.prepare("UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL").run(nowIso(), userId);
    audit(db, { actorId: userId, action: "auth.password_reset", entity: "user", entityId: userId, ip: meta.ip });
    securityEvent(db, { userId, type: "password_reset_completed", severity: "medium", ip: meta.ip });
  });
  return { reset: true };
}

export async function verifyEmail(db: DatabaseSync, token: string, meta: RequestMeta) {
  const { consumeEmailToken } = await import("../auth");
  const userId = consumeEmailToken(db, token, "verify");
  if (!userId) throw new ApiError(400, "invalid_token", "This verification link is invalid or has expired.");
  const already = db.prepare("SELECT email_verified_at FROM users WHERE id = ?").get(userId) as
    | { email_verified_at: string | null }
    | undefined;
  if (!already) throw new ApiError(404, "user_not_found", "User not found.");
  if (!already.email_verified_at) {
    transaction(db, () => {
      db.prepare("UPDATE users SET email_verified_at = ?, updated_at = ? WHERE id = ?").run(nowIso(), nowIso(), userId);
      audit(db, { actorId: userId, action: "auth.email_verified", entity: "user", entityId: userId, ip: meta.ip });
    });
  }
  const referral = transaction(db, () => releaseReferral(db, userId));
  return { verified: true, referral };
}

export async function changePassword(
  db: DatabaseSync,
  userId: string,
  input: { currentPassword: string; newPassword: string },
  meta: RequestMeta,
) {
  const row = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(userId) as { password_hash: string } | undefined;
  if (!row) throw new ApiError(404, "user_not_found", "User not found.");
  const valid = await bcrypt.compare(input.currentPassword, row.password_hash);
  if (!valid) throw new ApiError(401, "invalid_credentials", "Current password is incorrect.");
  const hash = await bcrypt.hash(input.newPassword, 11);
  db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(hash, nowIso(), userId);
  audit(db, { actorId: userId, action: "auth.password_changed", entity: "user", entityId: userId, ip: meta.ip });
  securityEvent(db, { userId, type: "password_changed", severity: "medium", ip: meta.ip });
}

export function updateProfile(
  db: DatabaseSync,
  userId: string,
  input: { name?: string; bio?: string; city?: string },
) {
  const current = db.prepare("SELECT name, bio, city FROM users WHERE id = ?").get(userId) as
    | { name: string; bio: string | null; city: string | null }
    | undefined;
  if (!current) throw new ApiError(404, "user_not_found", "User not found.");
  db.prepare("UPDATE users SET name = ?, bio = ?, city = ?, updated_at = ? WHERE id = ?").run(
    input.name ?? current.name,
    input.bio ?? current.bio,
    input.city ?? current.city,
    nowIso(),
    userId,
  );
  const updated = db
    .prepare("SELECT id, name, bio, city, avatar_url FROM users WHERE id = ?")
    .get(userId) as { id: string; name: string; bio: string | null; city: string | null; avatar_url: string | null };
  return {
    id: updated.id,
    name: updated.name,
    bio: updated.bio,
    city: updated.city,
    avatarUrl: updated.avatar_url,
  };
}

export function normalizeInvite(code: string): string {
  return normalizeReferralCode(code);
}
