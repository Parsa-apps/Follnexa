import type { DatabaseSync } from "node:sqlite";
import { ApiError } from "../http";
import { nowIso } from "../util";

interface TransactionRow {
  id: string;
  amount: number;
  type: string;
  description: string;
  balance_after: number;
  created_at: string;
  reference_type: string | null;
  reference_id: string | null;
}

interface ReferralDashboardRow {
  id: string;
  status: string;
  reward_referrer: number;
  reward_referred: number;
  created_at: string;
  rewarded_at: string | null;
  flagged_reason: string | null;
  referred_name: string;
}

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  body: string;
  href: string | null;
  read_at: string | null;
  created_at: string;
}

export function pointHistory(db: DatabaseSync, userId: string, page = 1, pageSize = 30) {
  const total = db.prepare("SELECT COUNT(*) AS count FROM transactions WHERE user_id = ?").get(userId) as { count: number };
  const rows = db
    .prepare(
      `SELECT id, amount, type, description, balance_after, created_at, reference_type, reference_id
       FROM transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    )
    .all(userId, pageSize, (page - 1) * pageSize) as unknown as TransactionRow[];
  const balance = db.prepare("SELECT points_balance FROM users WHERE id = ?").get(userId) as { points_balance: number };
  const totals = db
    .prepare(
      `SELECT
        COALESCE(SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END), 0) AS earned,
        COALESCE(SUM(CASE WHEN amount < 0 THEN -amount ELSE 0 END), 0) AS spent
       FROM transactions WHERE user_id = ?`,
    )
    .get(userId) as { earned: number; spent: number };
  return {
    balance: balance.points_balance,
    earned: totals.earned,
    spent: totals.spent,
    items: rows.map((row) => ({
      id: row.id,
      amount: row.amount,
      type: row.type,
      description: row.description,
      balanceAfter: row.balance_after,
      createdAt: row.created_at,
      referenceType: row.reference_type,
      referenceId: row.reference_id,
    })),
    total: total.count,
    page,
    pageSize,
    pages: Math.max(1, Math.ceil(total.count / pageSize)),
  };
}

export function referralDashboard(db: DatabaseSync, userId: string) {
  const user = db.prepare("SELECT referral_code, email_verified_at FROM users WHERE id = ?").get(userId) as
    | { referral_code: string; email_verified_at: string | null }
    | undefined;
  if (!user) throw new ApiError(404, "user_not_found", "User not found.");
  const rows = db
    .prepare(
      `SELECT r.id, r.status, r.reward_referrer, r.reward_referred, r.created_at, r.rewarded_at, r.flagged_reason,
              u.name AS referred_name
       FROM referrals r JOIN users u ON u.id = r.referred_id
       WHERE r.referrer_id = ? ORDER BY r.created_at DESC`,
    )
    .all(userId) as unknown as ReferralDashboardRow[];
  const totals = db
    .prepare(
      `SELECT COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN status = 'rewarded' THEN reward_referrer ELSE 0 END), 0) AS earned,
        COALESCE(SUM(CASE WHEN status IN ('pending','flagged') THEN 1 ELSE 0 END), 0) AS pending
       FROM referrals WHERE referrer_id = ?`,
    )
    .get(userId) as { total: number; earned: number; pending: number };
  return {
    code: user.referral_code,
    emailVerified: Boolean(user.email_verified_at),
    totalInvited: totals.total,
    pointsEarned: totals.earned,
    pending: totals.pending,
    items: rows.map((row) => ({
      id: row.id,
      referredName: row.referred_name,
      status: row.status,
      rewardReferrer: row.reward_referrer,
      rewardReferred: row.reward_referred,
      createdAt: row.created_at,
      rewardedAt: row.rewarded_at,
      flaggedReason: row.flagged_reason,
    })),
  };
}

export function listNotifications(db: DatabaseSync, userId: string, limit = 50) {
  const rows = db
    .prepare("SELECT id, type, title, body, href, read_at, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT ?")
    .all(userId, limit) as unknown as NotificationRow[];
  return rows.map((row) => ({
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    href: row.href,
    readAt: row.read_at,
    createdAt: row.created_at,
  }));
}

export function markNotificationRead(db: DatabaseSync, userId: string, notificationId: string) {
  const result = db
    .prepare("UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ? AND read_at IS NULL")
    .run(nowIso(), notificationId, userId);
  if (Number(result.changes) === 0) {
    const exists = db.prepare("SELECT 1 FROM notifications WHERE id = ? AND user_id = ?").get(notificationId, userId);
    if (!exists) throw new ApiError(404, "notification_not_found", "Notification not found.");
  }
  return { read: true };
}

export function markAllNotificationsRead(db: DatabaseSync, userId: string) {
  const result = db
    .prepare("UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL")
    .run(nowIso(), userId);
  return { updated: Number(result.changes) };
}

export function getNotificationPreferences(db: DatabaseSync, userId: string) {
  let row = db
    .prepare("SELECT orders, campaigns, marketing, account FROM notification_preferences WHERE user_id = ?")
    .get(userId) as Record<string, number> | undefined;
  if (!row) {
    db.prepare("INSERT INTO notification_preferences (user_id) VALUES (?)").run(userId);
    row = { orders: 1, campaigns: 1, marketing: 0, account: 1 };
  }
  return {
    orders: Boolean(row.orders),
    campaigns: Boolean(row.campaigns),
    marketing: Boolean(row.marketing),
    account: Boolean(row.account),
  };
}

export function updateNotificationPreferences(
  db: DatabaseSync,
  userId: string,
  input: { orders: boolean; campaigns: boolean; marketing: boolean; account: boolean },
) {
  db.prepare(
    `INSERT INTO notification_preferences (user_id, orders, campaigns, marketing, account)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET orders = excluded.orders, campaigns = excluded.campaigns,
       marketing = excluded.marketing, account = excluded.account`,
  ).run(userId, input.orders ? 1 : 0, input.campaigns ? 1 : 0, input.marketing ? 1 : 0, input.account ? 1 : 0);
  return input;
}
