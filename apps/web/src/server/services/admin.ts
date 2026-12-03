import type { DatabaseSync } from "node:sqlite";
import type { AdminStats, Role, ServiceCategory, ServiceStatus } from "@follnexa/core";
import { ApiError } from "../http";
import { applyPoints } from "../points";
import { audit, securityEvent } from "../audit";
import { notify } from "../notify";
import { approveFlaggedReferral } from "../referrals";
import { actOnOrder, listOrders } from "./marketplace";
import { cancelCampaign } from "./campaigns";
import { newId, nowIso } from "../util";

interface UserListRow {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: string;
  points_balance: number;
  email_verified_at: string | null;
  city: string | null;
  created_at: string;
  last_login_at: string | null;
  referral_code: string;
  orders_count: number;
  services_count: number;
}

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: string;
  points_balance: number;
  created_at: string;
  last_login_at: string | null;
  referral_code: string;
}

interface AdminTransactionRow {
  id: string;
  amount: number;
  type: string;
  description: string;
  balance_after: number;
  created_at: string;
}

interface AdminSessionRow {
  id: string;
  ip: string | null;
  user_agent: string | null;
  created_at: string;
  last_seen_at: string;
}

interface AdminServiceRow {
  id: string;
  title: string;
  title_fa: string;
  category: ServiceCategory;
  price_points: number;
  status: ServiceStatus;
  created_at: string;
  seller_id: string;
  seller_name: string;
}

interface AdminDisputeRow {
  id: string;
  order_id: string;
  reason: string;
  status: string;
  created_at: string;
  price_points: number;
  order_status: string;
  service_title: string;
  buyer_name: string;
  seller_name: string;
}

interface AdminReferralRow {
  id: string;
  code: string;
  status: string;
  reward_referrer: number;
  reward_referred: number;
  created_at: string;
  rewarded_at: string | null;
  flagged_reason: string | null;
  referrer_name: string;
  referrer_email: string;
  referred_name: string;
  referred_email: string;
}

interface AdminCampaignRow {
  id: string;
  title: string;
  status: string;
  budget_points: number;
  escrow_points: number;
  created_at: string;
  brand_name: string;
  accepted_count: number;
}

interface AdminLedgerRow {
  id: string;
  amount: number;
  type: string;
  description: string;
  balance_after: number;
  created_at: string;
  user_name: string;
  user_email: string;
}

interface AuditLogRow {
  id: string;
  action: string;
  entity: string;
  entity_id: string | null;
  metadata: string | null;
  ip: string | null;
  created_at: string;
  actor_name: string | null;
}

interface SecurityEventRow {
  id: string;
  type: string;
  severity: string;
  ip: string | null;
  metadata: string | null;
  created_at: string;
  user_name: string | null;
}

export function adminStats(db: DatabaseSync): AdminStats {
  const row = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM users WHERE status <> 'deleted') AS users,
        (SELECT COUNT(*) FROM users WHERE status = 'active') AS active_users,
        (SELECT COUNT(*) FROM users WHERE role = 'creator' AND status = 'active') AS creators,
        (SELECT COUNT(*) FROM services) AS services,
        (SELECT COUNT(*) FROM services WHERE status = 'active') AS active_services,
        (SELECT COUNT(*) FROM orders) AS orders,
        (SELECT COUNT(*) FROM orders WHERE status IN ('pending','in_progress','delivered','disputed')) AS open_orders,
        (SELECT COUNT(*) FROM orders WHERE status = 'completed') AS completed_orders,
        (SELECT COALESCE(SUM(price_points),0) FROM orders WHERE status = 'completed') AS gmv_points,
        (SELECT COALESCE(SUM(points_balance),0) FROM users) AS points_in_circulation,
        (SELECT COUNT(*) FROM disputes WHERE status = 'open') AS open_disputes,
        (SELECT COUNT(*) FROM campaigns WHERE status IN ('open','in_progress')) AS open_campaigns,
        (SELECT COUNT(*) FROM referrals WHERE status IN ('pending','flagged')) AS pending_referrals,
        (SELECT COUNT(*) FROM users WHERE created_at >= ?) AS signups_last_7,
        (SELECT COALESCE(SUM(fee_points),0) FROM orders WHERE status = 'completed') AS revenue_points`,
    )
    .get(new Date(Date.now() - 7 * 24 * 3600_000).toISOString()) as Record<string, number>;
  return {
    users: row.users ?? 0,
    activeUsers: row.active_users ?? 0,
    creators: row.creators ?? 0,
    services: row.services ?? 0,
    activeServices: row.active_services ?? 0,
    orders: row.orders ?? 0,
    openOrders: row.open_orders ?? 0,
    completedOrders: row.completed_orders ?? 0,
    gmvPoints: row.gmv_points ?? 0,
    pointsInCirculation: row.points_in_circulation ?? 0,
    openDisputes: row.open_disputes ?? 0,
    openCampaigns: row.open_campaigns ?? 0,
    pendingReferrals: row.pending_referrals ?? 0,
    signupsLast7Days: row.signups_last_7 ?? 0,
    revenuePoints: row.revenue_points ?? 0,
  };
}

export function chartData(db: DatabaseSync) {
  const since = new Date(Date.now() - 13 * 24 * 3600_000).toISOString().slice(0, 10);
  const rows = db
    .prepare(
      `SELECT substr(day, 1, 10) AS date,
        SUM(signups) AS signups, SUM(orders) AS orders, SUM(revenue) AS revenue
       FROM (
         SELECT created_at AS day, 1 AS signups, 0 AS orders, 0 AS revenue FROM users WHERE created_at >= ?
         UNION ALL
         SELECT created_at AS day, 0, 1, 0 FROM orders WHERE created_at >= ?
         UNION ALL
         SELECT created_at AS day, 0, 0, fee_points FROM orders WHERE status = 'completed' AND created_at >= ?
       ) GROUP BY substr(day, 1, 10) ORDER BY date ASC`,
    )
    .all(since, since, since) as { date: string; signups: number; orders: number; revenue: number }[];
  const map = new Map(rows.map((row) => [row.date, row]));
  return Array.from({ length: 14 }, (_, index) => {
    const date = new Date(Date.now() - (13 - index) * 24 * 3600_000).toISOString().slice(0, 10);
    const row = map.get(date);
    return { date, signups: row?.signups ?? 0, orders: row?.orders ?? 0, revenue: row?.revenue ?? 0 };
  });
}

export function listUsers(
  db: DatabaseSync,
  query: { q?: string; role?: Role; status?: string; page: number; pageSize: number },
) {
  const where: string[] = ["1 = 1"];
  const params: (string | number)[] = [];
  if (query.q) {
    const pattern = `%${query.q.replace(/[\\%_]/g, (match) => `\\${match}`)}%`;
    where.push("(u.name LIKE ? ESCAPE '\\' OR u.email LIKE ? ESCAPE '\\')");
    params.push(pattern, pattern);
  }
  if (query.role) {
    where.push("u.role = ?");
    params.push(query.role);
  }
  if (query.status) {
    where.push("u.status = ?");
    params.push(query.status);
  }
  const whereSql = where.join(" AND ");
  const total = db.prepare(`SELECT COUNT(*) AS count FROM users u WHERE ${whereSql}`).get(...params) as { count: number };
  const rows = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.status, u.points_balance, u.email_verified_at, u.city,
              u.created_at, u.last_login_at, u.referral_code,
              (SELECT COUNT(*) FROM orders o WHERE o.buyer_id = u.id) AS orders_count,
              (SELECT COUNT(*) FROM services s WHERE s.seller_id = u.id) AS services_count
       FROM users u WHERE ${whereSql} ORDER BY u.created_at DESC LIMIT ? OFFSET ?`,
    )
    .all(...params, query.pageSize, (query.page - 1) * query.pageSize) as unknown as UserListRow[];
  return {
    items: rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      status: row.status,
      pointsBalance: row.points_balance,
      emailVerified: Boolean(row.email_verified_at),
      city: row.city,
      createdAt: row.created_at,
      lastLoginAt: row.last_login_at,
      referralCode: row.referral_code,
      ordersCount: row.orders_count,
      servicesCount: row.services_count,
    })),
    total: total.count,
    page: query.page,
    pageSize: query.pageSize,
    pages: Math.max(1, Math.ceil(total.count / query.pageSize)),
  };
}

export function adminUserDetail(db: DatabaseSync, userId: string) {
  const user = db.prepare("SELECT id, name, email, role, status, points_balance, created_at, last_login_at, referral_code FROM users WHERE id = ?").get(userId) as
    | AdminUserRow
    | undefined;
  if (!user) return null;
  const transactions = db
    .prepare("SELECT id, amount, type, description, balance_after, created_at FROM transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50")
    .all(userId) as unknown as AdminTransactionRow[];
  const sessions = db
    .prepare("SELECT id, ip, user_agent, created_at, last_seen_at FROM sessions WHERE user_id = ? AND revoked_at IS NULL ORDER BY created_at DESC LIMIT 20")
    .all(userId) as unknown as AdminSessionRow[];
  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      pointsBalance: user.points_balance,
      createdAt: user.created_at,
      lastLoginAt: user.last_login_at,
      referralCode: user.referral_code,
    },
    transactions: transactions.map((tx) => ({
      id: tx.id,
      amount: tx.amount,
      type: tx.type,
      description: tx.description,
      balanceAfter: tx.balance_after,
      createdAt: tx.created_at,
    })),
    sessions: sessions.map((session) => ({
      id: session.id,
      ip: session.ip,
      userAgent: session.user_agent,
      createdAt: session.created_at,
      lastSeenAt: session.last_seen_at,
    })),
  };
}

export function updateUser(
  db: DatabaseSync,
  targetId: string,
  adminId: string,
  input: { role?: Role; status?: "active" | "suspended" },
  ip: string,
) {
  if (targetId === adminId && (input.role || input.status)) {
    throw new ApiError(400, "self_modification", "You cannot change your own role or status here.");
  }
  const target = db.prepare("SELECT id, role, status, name FROM users WHERE id = ?").get(targetId) as
    | { id: string; role: Role; status: string; name: string }
    | undefined;
  if (!target) throw new ApiError(404, "user_not_found", "User not found.");
  if (target.role === "admin" && ((input.role && input.role !== "admin") || input.status === "suspended")) {
    const admins = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND status = 'active'").get() as {
      count: number;
    };
    if (admins.count <= 1) throw new ApiError(409, "last_admin", "At least one active administrator is required.");
  }
  const nextRole = input.role ?? target.role;
  const nextStatus = input.status ?? target.status;
  db.prepare("UPDATE users SET role = ?, status = ?, updated_at = ? WHERE id = ?").run(
    nextRole,
    nextStatus,
    nowIso(),
    targetId,
  );
  if (nextStatus === "suspended") {
    db.prepare("UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL").run(nowIso(), targetId);
    notify(db, targetId, {
      type: "account",
      title: "Account suspended",
      body: "Your account was suspended. Contact support if you believe this is a mistake.",
    });
  } else if (target.status === "suspended" && nextStatus === "active") {
    notify(db, targetId, {
      type: "account",
      title: "Account restored",
      body: "Your account is active again. Welcome back.",
      href: "/dashboard",
    });
  }
  audit(db, {
    actorId: adminId,
    action: "admin.user.updated",
    entity: "user",
    entityId: targetId,
    ip,
    metadata: { previousRole: target.role, role: nextRole, previousStatus: target.status, status: nextStatus },
  });
  securityEvent(db, {
    userId: targetId,
    type: nextStatus === "suspended" ? "admin_suspended_account" : "admin_user_update",
    severity: "high",
    ip,
    metadata: { adminId, role: nextRole, status: nextStatus },
  });
  return { updated: true };
}

export function adjustPoints(
  db: DatabaseSync,
  adminId: string,
  input: { userId: string; amount: number; reason: string },
  ip: string,
) {
  const user = db.prepare("SELECT id FROM users WHERE id = ?").get(input.userId);
  if (!user) throw new ApiError(404, "user_not_found", "User not found.");
  const result = applyPoints(db, {
    userId: input.userId,
    amount: input.amount,
    type: "admin_adjustment",
    description: input.reason,
    idempotencyKey: `admin:${newId()}`,
    createdBy: adminId,
  });
  notify(db, input.userId, {
    type: "account",
    title: input.amount > 0 ? "Points added" : "Points adjusted",
    body: `${input.amount > 0 ? "+" : ""}${input.amount} points · ${input.reason}`,
    href: "/points",
  });
  audit(db, {
    actorId: adminId,
    action: "admin.points.adjusted",
    entity: "user",
    entityId: input.userId,
    ip,
    metadata: { amount: input.amount, reason: input.reason, balanceAfter: result.balance },
  });
  securityEvent(db, {
    userId: input.userId,
    type: "admin_points_adjustment",
    severity: "medium",
    ip,
    metadata: { adminId, amount: input.amount },
  });
  return result;
}

export function adminServices(
  db: DatabaseSync,
  query: { q?: string; status?: ServiceStatus; category?: ServiceCategory; page: number; pageSize: number },
) {
  const where: string[] = ["1 = 1"];
  const params: (string | number)[] = [];
  if (query.q) {
    const pattern = `%${query.q.replace(/[\\%_]/g, (match) => `\\${match}`)}%`;
    where.push("(s.title LIKE ? ESCAPE '\\' OR s.title_fa LIKE ? ESCAPE '\\' OR u.name LIKE ? ESCAPE '\\')");
    params.push(pattern, pattern, pattern);
  }
  if (query.status) {
    where.push("s.status = ?");
    params.push(query.status);
  }
  if (query.category) {
    where.push("s.category = ?");
    params.push(query.category);
  }
  const whereSql = where.join(" AND ");
  const total = db
    .prepare(`SELECT COUNT(*) AS count FROM services s JOIN users u ON u.id = s.seller_id WHERE ${whereSql}`)
    .get(...params) as { count: number };
  const rows = db
    .prepare(
      `SELECT s.id, s.title, s.title_fa, s.category, s.price_points, s.status, s.created_at,
              u.id AS seller_id, u.name AS seller_name
       FROM services s JOIN users u ON u.id = s.seller_id WHERE ${whereSql}
       ORDER BY s.created_at DESC LIMIT ? OFFSET ?`,
    )
    .all(...params, query.pageSize, (query.page - 1) * query.pageSize) as unknown as AdminServiceRow[];
  return {
    items: rows.map((row) => ({
      id: row.id,
      title: row.title,
      titleFa: row.title_fa,
      category: row.category,
      pricePoints: row.price_points,
      status: row.status,
      createdAt: row.created_at,
      sellerId: row.seller_id,
      sellerName: row.seller_name,
    })),
    total: total.count,
    page: query.page,
    pageSize: query.pageSize,
    pages: Math.max(1, Math.ceil(total.count / query.pageSize)),
  };
}

export function moderateService(
  db: DatabaseSync,
  serviceId: string,
  adminId: string,
  status: ServiceStatus,
  ip: string,
) {
  const row = db.prepare("SELECT id, seller_id, status FROM services WHERE id = ?").get(serviceId) as
    | { id: string; seller_id: string; status: string }
    | undefined;
  if (!row) throw new ApiError(404, "service_not_found", "Service not found.");
  db.prepare("UPDATE services SET status = ?, updated_at = ? WHERE id = ?").run(status, nowIso(), serviceId);
  notify(db, row.seller_id, {
    type: "account",
    title: "Service status updated",
    body: `Your service was moved to ${status} by an administrator.`,
    href: "/marketplace",
  });
  audit(db, {
    actorId: adminId,
    action: "admin.service.moderated",
    entity: "service",
    entityId: serviceId,
    ip,
    metadata: { previous: row.status, status },
  });
  return { updated: true };
}

export function adminOrders(db: DatabaseSync) {
  return listOrders(db, "", "admin", "all");
}

export function adminDisputes(db: DatabaseSync) {
  const rows = db
    .prepare(
      `SELECT d.id, d.order_id, d.reason, d.status, d.created_at, o.price_points, o.status AS order_status,
              s.title AS service_title, buyer.name AS buyer_name, seller.name AS seller_name
       FROM disputes d JOIN orders o ON o.id = d.order_id JOIN services s ON s.id = o.service_id
       JOIN users buyer ON buyer.id = o.buyer_id JOIN users seller ON seller.id = o.seller_id
       ORDER BY CASE d.status WHEN 'open' THEN 0 ELSE 1 END, d.created_at DESC LIMIT 100`,
    )
    .all() as unknown as AdminDisputeRow[];
  return rows.map((row) => ({
    id: row.id,
    orderId: row.order_id,
    reason: row.reason,
    status: row.status,
    createdAt: row.created_at,
    pricePoints: row.price_points,
    orderStatus: row.order_status,
    serviceTitle: row.service_title,
    buyerName: row.buyer_name,
    sellerName: row.seller_name,
  }));
}

export function resolveDispute(
  db: DatabaseSync,
  disputeId: string,
  admin: { id: string; role: Role; name: string },
  resolution: "refund" | "release",
  note: string,
  ip: string,
) {
  const dispute = db.prepare("SELECT order_id, status FROM disputes WHERE id = ?").get(disputeId) as
    | { order_id: string; status: string }
    | undefined;
  if (!dispute) throw new ApiError(404, "dispute_not_found", "Dispute not found.");
  if (dispute.status !== "open") throw new ApiError(409, "dispute_closed", "This dispute is already closed.");
  actOnOrder(db, dispute.order_id, admin, resolution, note);
  audit(db, {
    actorId: admin.id,
    action: `admin.dispute.${resolution}`,
    entity: "dispute",
    entityId: disputeId,
    ip,
    metadata: { orderId: dispute.order_id },
  });
  return { resolved: true };
}

export function adminReferrals(db: DatabaseSync) {
  const rows = db
    .prepare(
      `SELECT r.id, r.code, r.status, r.reward_referrer, r.reward_referred, r.created_at, r.rewarded_at,
              r.flagged_reason, referrer.name AS referrer_name, referrer.email AS referrer_email,
              referred.name AS referred_name, referred.email AS referred_email
       FROM referrals r JOIN users referrer ON referrer.id = r.referrer_id
       JOIN users referred ON referred.id = r.referred_id
       ORDER BY CASE r.status WHEN 'flagged' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END, r.created_at DESC LIMIT 100`,
    )
    .all() as unknown as AdminReferralRow[];
  return rows.map((row) => ({
    id: row.id,
    code: row.code,
    status: row.status,
    rewardReferrer: row.reward_referrer,
    rewardReferred: row.reward_referred,
    createdAt: row.created_at,
    rewardedAt: row.rewarded_at,
    flaggedReason: row.flagged_reason,
    referrerName: row.referrer_name,
    referrerEmail: row.referrer_email,
    referredName: row.referred_name,
    referredEmail: row.referred_email,
  }));
}

export function moderateReferral(
  db: DatabaseSync,
  referralId: string,
  adminId: string,
  action: "approve" | "void",
  ip: string,
) {
  if (action === "approve") {
    try {
      approveFlaggedReferral(db, referralId, adminId);
    } catch (error) {
      if (error instanceof Error && error.message === "referral_not_found") {
        throw new ApiError(404, "referral_not_found", "Referral not found.");
      }
      if (error instanceof Error && error.message === "referred_user_unverified") {
        throw new ApiError(409, "unverified", "The invited user has not verified their email yet.");
      }
      throw new ApiError(409, "cannot_approve", "This referral cannot be approved.");
    }
  } else {
    const row = db.prepare("SELECT id FROM referrals WHERE id = ?").get(referralId);
    if (!row) throw new ApiError(404, "referral_not_found", "Referral not found.");
    db.prepare("UPDATE referrals SET status = 'void', flagged_reason = 'admin_void' WHERE id = ?").run(referralId);
    audit(db, { actorId: adminId, action: "admin.referral.voided", entity: "referral", entityId: referralId, ip });
  }
  return { updated: true };
}

export function adminCampaigns(db: DatabaseSync) {
  const rows = db
    .prepare(
      `SELECT c.id, c.title, c.status, c.budget_points, c.escrow_points, c.created_at, u.name AS brand_name,
              (SELECT COUNT(*) FROM campaign_applications ca WHERE ca.campaign_id = c.id AND ca.status = 'accepted') AS accepted_count
       FROM campaigns c JOIN users u ON u.id = c.brand_id ORDER BY c.created_at DESC LIMIT 100`,
    )
    .all() as unknown as AdminCampaignRow[];
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    status: row.status,
    budgetPoints: row.budget_points,
    escrowPoints: row.escrow_points,
    createdAt: row.created_at,
    brandName: row.brand_name,
    acceptedCount: row.accepted_count,
  }));
}

export function moderateCampaign(
  db: DatabaseSync,
  campaignId: string,
  admin: { id: string; role: Role },
  action: "cancel" | "remove",
  ip: string,
  reason?: string,
) {
  const campaign = db.prepare("SELECT status, brand_id FROM campaigns WHERE id = ?").get(campaignId) as
    | { status: string; brand_id: string }
    | undefined;
  if (!campaign) throw new ApiError(404, "campaign_not_found", "Campaign not found.");
  if (campaign.status !== "completed" && campaign.status !== "cancelled") {
    cancelCampaign(db, campaignId, admin, reason ?? "Administrative action");
  }
  if (action === "remove") {
    db.prepare("UPDATE campaigns SET status = 'removed', updated_at = ? WHERE id = ?").run(nowIso(), campaignId);
  }
  audit(db, {
    actorId: admin.id,
    action: `admin.campaign.${action}`,
    entity: "campaign",
    entityId: campaignId,
    ip,
    metadata: { reason: reason ?? null },
  });
  return { updated: true };
}

export function adminTransactions(db: DatabaseSync, query: { q?: string; type?: string; page: number; pageSize: number }) {
  const where: string[] = ["1 = 1"];
  const params: (string | number)[] = [];
  if (query.q) {
    const pattern = `%${query.q.replace(/[\\%_]/g, (match) => `\\${match}`)}%`;
    where.push("(u.name LIKE ? ESCAPE '\\' OR u.email LIKE ? ESCAPE '\\' OR t.description LIKE ? ESCAPE '\\')");
    params.push(pattern, pattern, pattern);
  }
  if (query.type) {
    where.push("t.type = ?");
    params.push(query.type);
  }
  const whereSql = where.join(" AND ");
  const total = db
    .prepare(`SELECT COUNT(*) AS count FROM transactions t JOIN users u ON u.id = t.user_id WHERE ${whereSql}`)
    .get(...params) as { count: number };
  const rows = db
    .prepare(
      `SELECT t.id, t.amount, t.type, t.description, t.balance_after, t.created_at,
              u.name AS user_name, u.email AS user_email
       FROM transactions t JOIN users u ON u.id = t.user_id WHERE ${whereSql}
       ORDER BY t.created_at DESC LIMIT ? OFFSET ?`,
    )
    .all(...params, query.pageSize, (query.page - 1) * query.pageSize) as unknown as AdminLedgerRow[];
  return {
    items: rows.map((row) => ({
      id: row.id,
      amount: row.amount,
      type: row.type,
      description: row.description,
      balanceAfter: row.balance_after,
      createdAt: row.created_at,
      userName: row.user_name,
      userEmail: row.user_email,
    })),
    total: total.count,
    page: query.page,
    pageSize: query.pageSize,
    pages: Math.max(1, Math.ceil(total.count / query.pageSize)),
  };
}

export function auditLogs(db: DatabaseSync, page = 1, pageSize = 50) {
  const total = db.prepare("SELECT COUNT(*) AS count FROM audit_logs").get() as { count: number };
  const rows = db
    .prepare(
      `SELECT a.id, a.action, a.entity, a.entity_id, a.metadata, a.ip, a.created_at, u.name AS actor_name
       FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_id
       ORDER BY a.created_at DESC LIMIT ? OFFSET ?`,
    )
    .all(pageSize, (page - 1) * pageSize) as unknown as AuditLogRow[];
  return {
    items: rows.map((row) => ({
      id: row.id,
      action: row.action,
      entity: row.entity,
      entityId: row.entity_id,
      metadata: row.metadata,
      ip: row.ip,
      createdAt: row.created_at,
      actorName: row.actor_name,
    })),
    total: total.count,
    page,
    pageSize,
    pages: Math.max(1, Math.ceil(total.count / pageSize)),
  };
}

export function securityEvents(db: DatabaseSync, page = 1, pageSize = 50) {
  const total = db.prepare("SELECT COUNT(*) AS count FROM security_events").get() as { count: number };
  const rows = db
    .prepare(
      `SELECT e.id, e.type, e.severity, e.ip, e.metadata, e.created_at, u.name AS user_name
       FROM security_events e LEFT JOIN users u ON u.id = e.user_id
       ORDER BY e.created_at DESC LIMIT ? OFFSET ?`,
    )
    .all(pageSize, (page - 1) * pageSize) as unknown as SecurityEventRow[];
  return {
    items: rows.map((row) => ({
      id: row.id,
      type: row.type,
      severity: row.severity,
      ip: row.ip,
      metadata: row.metadata,
      createdAt: row.created_at,
      userName: row.user_name,
    })),
    total: total.count,
    page,
    pageSize,
    pages: Math.max(1, Math.ceil(total.count / pageSize)),
  };
}

export const EDITABLE_SETTINGS = [
  "platform_name",
  "support_email",
  "registration_open",
  "maintenance_mode",
  "announcement_en",
  "announcement_fa",
] as const;

export function getSettings(db: DatabaseSync): Record<string, string> {
  const rows = db.prepare("SELECT key, value FROM settings").all() as { key: string; value: string }[];
  return Object.fromEntries(rows.map((row) => [row.key, row.value]));
}

export function updateSettings(
  db: DatabaseSync,
  adminId: string,
  input: Record<string, string>,
  ip: string,
) {
  for (const key of Object.keys(input)) {
    if (!(EDITABLE_SETTINGS as readonly string[]).includes(key)) {
      throw new ApiError(422, "setting_not_editable", `${key} is managed in code and cannot be changed at runtime.`);
    }
  }
  if (input.registration_open && !["true", "false"].includes(input.registration_open)) {
    throw new ApiError(422, "invalid_setting", "registration_open must be true or false.");
  }
  if (input.maintenance_mode && !["true", "false"].includes(input.maintenance_mode)) {
    throw new ApiError(422, "invalid_setting", "maintenance_mode must be true or false.");
  }
  for (const [key, value] of Object.entries(input)) {
    db.prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    ).run(key, value, nowIso());
  }
  audit(db, {
    actorId: adminId,
    action: "admin.settings.updated",
    entity: "settings",
    entityId: null,
    ip,
    metadata: { keys: Object.keys(input) },
  });
  return getSettings(db);
}
