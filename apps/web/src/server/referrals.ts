import type { DatabaseSync } from "node:sqlite";
import {
  evaluateReferral,
  normalizeReferralCode,
  referralRewards,
  type ReferralDecision,
} from "@follnexa/core";
import { newId, nowIso } from "./util";
import { applyPoints } from "./points";
import { notify } from "./notify";
import { audit } from "./audit";

export interface ReferralRow {
  id: string;
  referrer_id: string;
  referred_id: string;
  code: string;
  status: "pending" | "rewarded" | "flagged" | "void";
  reward_referrer: number;
  reward_referred: number;
  ip: string | null;
  flagged_reason: string | null;
  created_at: string;
  rewarded_at: string | null;
}

export function findReferrer(db: DatabaseSync, code: string): { id: string; name: string; status: string; email_verified_at: string | null; signup_ip: string | null } | undefined {
  return db
    .prepare("SELECT id, name, status, email_verified_at, signup_ip FROM users WHERE referral_code = ?")
    .get(normalizeReferralCode(code)) as
    | { id: string; name: string; status: string; email_verified_at: string | null; signup_ip: string | null }
    | undefined;
}

export function createPendingReferral(
  db: DatabaseSync,
  referrerId: string,
  referredId: string,
  code: string,
  ip: string,
): string {
  const id = newId();
  db.prepare(
    `INSERT INTO referrals (id, referrer_id, referred_id, code, status, ip, created_at, reward_referrer, reward_referred)
     VALUES (?, ?, ?, ?, 'pending', ?, ?, 0, 0)`,
  ).run(id, referrerId, referredId, normalizeReferralCode(code), ip, nowIso());
  db.prepare("UPDATE users SET referred_by = ?, updated_at = ? WHERE id = ?").run(referrerId, nowIso(), referredId);
  return id;
}

function reward(db: DatabaseSync, referral: ReferralRow): void {
  const rewards = referralRewards();
  const timestamp = nowIso();
  db.prepare(
    `UPDATE referrals SET status = 'rewarded', reward_referrer = ?, reward_referred = ?, rewarded_at = ?, flagged_reason = NULL
     WHERE id = ?`,
  ).run(rewards.referrer, rewards.referred, timestamp, referral.id);
  applyPoints(db, {
    userId: referral.referrer_id,
    amount: rewards.referrer,
    type: "referral_bonus",
    description: "Referral reward",
    idempotencyKey: `referral:${referral.id}:referrer`,
    referenceType: "referral",
    referenceId: referral.id,
  });
  applyPoints(db, {
    userId: referral.referred_id,
    amount: rewards.referred,
    type: "referral_join",
    description: "Welcome referral reward",
    idempotencyKey: `referral:${referral.id}:referred`,
    referenceType: "referral",
    referenceId: referral.id,
  });
  notify(db, referral.referrer_id, {
    type: "account",
    title: "Referral reward released",
    body: `You earned ${rewards.referrer} points because your invited creator verified their email.`,
    href: "/referrals",
  });
  notify(db, referral.referred_id, {
    type: "account",
    title: "Welcome reward added",
    body: `Your invite bonus of ${rewards.referred} points is now in your balance.`,
    href: "/points",
  });
}

/**
 * Called after email verification and by an admin when manually approving a
 * flagged invite. Safe to call repeatedly: already-rewarded rows are untouched.
 */
export function releaseReferral(db: DatabaseSync, referredId: string, actorId?: string): ReferralDecision | null {
  const row = db.prepare("SELECT * FROM referrals WHERE referred_id = ?").get(referredId) as ReferralRow | undefined;
  if (!row || row.status === "rewarded" || row.status === "void") return null;

  const referrer = db
    .prepare("SELECT id, status, email_verified_at, signup_ip FROM users WHERE id = ?")
    .get(row.referrer_id) as
    | { id: string; status: string; email_verified_at: string | null; signup_ip: string | null }
    | undefined;
  const referred = db
    .prepare("SELECT id, email_verified_at, signup_ip FROM users WHERE id = ?")
    .get(row.referred_id) as { id: string; email_verified_at: string | null; signup_ip: string | null } | undefined;
  if (!referrer || !referred) return { status: "reject", reason: "missing_user" };

  const sameIp = Boolean(referrer.signup_ip && referred.signup_ip && referrer.signup_ip === referred.signup_ip);
  const decision = evaluateReferral({
    referrerId: row.referrer_id,
    referredId: row.referred_id,
    referrerEmailVerified: Boolean(referrer.email_verified_at),
    referredEmailVerified: Boolean(referred.email_verified_at),
    alreadyReferred: false,
    sameIp,
    referrerStatus: referrer.status,
  });

  if (decision.status === "reward") {
    reward(db, row);
    audit(db, {
      actorId: actorId ?? null,
      action: "referral.rewarded",
      entity: "referral",
      entityId: row.id,
      metadata: { referrer: row.referrer_id, referred: row.referred_id },
    });
  } else if (decision.status === "flagged") {
    db.prepare("UPDATE referrals SET status = 'flagged', flagged_reason = ? WHERE id = ?").run(
      decision.reason,
      row.id,
    );
    const admins = db.prepare("SELECT id FROM users WHERE role = 'admin' AND status = 'active'").all() as { id: string }[];
    for (const admin of admins) {
      notify(db, admin.id, {
        type: "account",
        title: "Referral needs review",
        body: `Referral ${row.id} was flagged: ${decision.reason}.`,
        href: "/admin/referrals",
      });
    }
  } else {
    db.prepare("UPDATE referrals SET status = 'void', flagged_reason = ? WHERE id = ?").run(decision.reason, row.id);
  }
  return decision;
}

export function approveFlaggedReferral(db: DatabaseSync, referralId: string, adminId: string): void {
  const row = db.prepare("SELECT * FROM referrals WHERE id = ?").get(referralId) as ReferralRow | undefined;
  if (!row) throw new Error("referral_not_found");
  if (row.status !== "flagged" && row.status !== "pending") throw new Error("referral_not_reviewable");
  const referred = db
    .prepare("SELECT email_verified_at FROM users WHERE id = ?")
    .get(row.referred_id) as { email_verified_at: string | null } | undefined;
  if (!referred?.email_verified_at) throw new Error("referred_user_unverified");
  reward(db, row);
  audit(db, {
    actorId: adminId,
    action: "referral.approved",
    entity: "referral",
    entityId: row.id,
    metadata: { previousStatus: row.status },
  });
}
