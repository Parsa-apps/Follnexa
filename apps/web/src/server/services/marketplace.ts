import type { DatabaseSync } from "node:sqlite";
import {
  isOpenOrder,
  splitOrderPrice,
  transitionOrder,
  type OrderAction,
  type OrderStatus,
  type Role,
  type ServiceCategory,
  type ServiceInput,
  type ServiceStatus,
} from "@follnexa/core";
import { ApiError } from "../http";
import { applyPoints } from "../points";
import { audit } from "../audit";
import { notify } from "../notify";
import { newId, nowIso, transaction } from "../util";

interface SellerRow {
  id: string;
  name: string;
  avatar_url: string | null;
  bio: string | null;
  city: string | null;
  headline: string | null;
  followers_range: string | null;
  engagement_rate: number | null;
  verified: number | null;
  categories: string | null;
  portfolio: string | null;
}

interface ServiceRow {
  id: string;
  seller_id: string;
  seller_name: string;
  seller_avatar_url: string | null;
  title: string;
  title_fa: string;
  description: string;
  description_fa: string;
  category: ServiceCategory;
  price_points: number;
  delivery_days: number;
  status: ServiceStatus;
  cover_color: string;
  created_at: string;
  rating: number;
  reviews_count: number;
}

export interface ServiceQuery {
  page: number;
  pageSize: number;
  q?: string;
  category?: ServiceCategory;
  sort: "newest" | "price-asc" | "price-desc" | "rating";
}

const SORT_SQL: Record<ServiceQuery["sort"], string> = {
  newest: "s.created_at DESC",
  "price-asc": "s.price_points ASC",
  "price-desc": "s.price_points DESC",
  rating: "rating DESC, reviews_count DESC",
};

function mapService(row: ServiceRow) {
  return {
    id: row.id,
    sellerId: row.seller_id,
    sellerName: row.seller_name,
    sellerAvatarUrl: row.seller_avatar_url,
    title: row.title,
    titleFa: row.title_fa,
    description: row.description,
    descriptionFa: row.description_fa,
    category: row.category,
    pricePoints: row.price_points,
    deliveryDays: row.delivery_days,
    status: row.status,
    coverColor: row.cover_color,
    rating: Math.round((row.rating ?? 0) * 10) / 10,
    reviewsCount: row.reviews_count,
    createdAt: row.created_at,
  };
}

const SERVICE_SELECT = `
  SELECT s.id, s.seller_id, u.name AS seller_name, u.avatar_url AS seller_avatar_url,
         s.title, s.title_fa, s.description, s.description_fa, s.category, s.price_points,
         s.delivery_days, s.status, s.cover_color, s.created_at,
         COALESCE((SELECT AVG(r.rating) FROM reviews r JOIN orders o ON o.id = r.order_id WHERE o.service_id = s.id), 0) AS rating,
         (SELECT COUNT(*) FROM reviews r JOIN orders o ON o.id = r.order_id WHERE o.service_id = s.id) AS reviews_count
  FROM services s JOIN users u ON u.id = s.seller_id
`;

export function listServices(db: DatabaseSync, query: ServiceQuery) {
  const where: string[] = ["s.status = 'active'", "u.status = 'active'"];
  const params: (string | number)[] = [];
  if (query.q) {
    const escaped = query.q.replace(/[\\%_]/g, (match) => `\\${match}`);
    where.push("(s.title LIKE ? ESCAPE '\\' OR s.title_fa LIKE ? ESCAPE '\\' OR s.description LIKE ? ESCAPE '\\' OR s.description_fa LIKE ? ESCAPE '\\')");
    const pattern = `%${escaped}%`;
    params.push(pattern, pattern, pattern, pattern);
  }
  if (query.category) {
    where.push("s.category = ?");
    params.push(query.category);
  }
  const whereSql = where.join(" AND ");
  const totalRow = db
    .prepare(`SELECT COUNT(*) AS count FROM services s JOIN users u ON u.id = s.seller_id WHERE ${whereSql}`)
    .get(...params) as { count: number };
  const offset = (query.page - 1) * query.pageSize;
  const rows = db
    .prepare(`${SERVICE_SELECT} WHERE ${whereSql} ORDER BY ${SORT_SQL[query.sort]} LIMIT ? OFFSET ?`)
    .all(...params, query.pageSize, offset) as unknown as ServiceRow[];
  return {
    items: rows.map(mapService),
    total: totalRow.count,
    page: query.page,
    pageSize: query.pageSize,
    pages: Math.max(1, Math.ceil(totalRow.count / query.pageSize)),
  };
}

export function categoryCounts(db: DatabaseSync) {
  return db
    .prepare(
      "SELECT category, COUNT(*) AS count FROM services WHERE status = 'active' GROUP BY category ORDER BY count DESC",
    )
    .all() as { category: ServiceCategory; count: number }[];
}

export function getService(db: DatabaseSync, id: string) {
  const row = db.prepare(`${SERVICE_SELECT} WHERE s.id = ?`).get(id) as unknown as ServiceRow | undefined;
  if (!row) return null;
  const seller = db
    .prepare(
      `SELECT u.id, u.name, u.avatar_url, u.bio, u.city, u.created_at,
              cp.headline, cp.followers_range, cp.engagement_rate, cp.verified, cp.categories, cp.portfolio
       FROM users u LEFT JOIN creator_profiles cp ON cp.user_id = u.id
       WHERE u.id = ? AND u.status = 'active'`,
    )
    .get(row.seller_id) as unknown as SellerRow | undefined;
  const reviews = db
    .prepare(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.name AS author_name, u.avatar_url AS author_avatar
       FROM reviews r JOIN orders o ON o.id = r.order_id JOIN users u ON u.id = r.author_id
       WHERE o.service_id = ? ORDER BY r.created_at DESC LIMIT 20`,
    )
    .all(id) as {
    id: string;
    rating: number;
    comment: string;
    created_at: string;
    author_name: string;
    author_avatar: string | null;
  }[];
  return {
    service: mapService(row),
    seller: seller
      ? {
          id: seller.id,
          name: seller.name,
          avatarUrl: seller.avatar_url,
          bio: seller.bio,
          city: seller.city,
          headline: seller.headline ?? null,
          followersRange: seller.followers_range ?? null,
          engagementRate: seller.engagement_rate ?? null,
          verified: Boolean(seller.verified),
          categories: seller.categories ? JSON.parse(String(seller.categories)) : [],
          portfolio: seller.portfolio ? JSON.parse(String(seller.portfolio)) : [],
        }
      : null,
    reviews: reviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.created_at,
      authorName: review.author_name,
      authorAvatarUrl: review.author_avatar,
    })),
  };
}

export function createService(db: DatabaseSync, sellerId: string, input: ServiceInput, actorRole: Role) {
  if (actorRole === "admin" || actorRole === "member" || actorRole === "creator") {
    // Any active member may sell; publishing promotes them to the creator role.
  } else {
    throw new ApiError(403, "creator_required", "Creator access is required to publish a service.");
  }
  const id = newId();
  const timestamp = nowIso();
  transaction(db, () => {
    db.prepare(
      `INSERT INTO services
        (id, seller_id, title, title_fa, description, description_fa, category, price_points, delivery_days, status, cover_color, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`,
    ).run(
      id,
      sellerId,
      input.title,
      input.titleFa,
      input.description,
      input.descriptionFa,
      input.category,
      input.pricePoints,
      input.deliveryDays,
      input.coverColor,
      timestamp,
      timestamp,
    );
    if (actorRole === "member") {
      db.prepare("UPDATE users SET role = 'creator', updated_at = ? WHERE id = ?").run(timestamp, sellerId);
      const profile = db.prepare("SELECT user_id FROM creator_profiles WHERE user_id = ?").get(sellerId);
      if (!profile) {
        db.prepare(
          `INSERT INTO creator_profiles
            (user_id, headline, bio, categories, portfolio, followers_range, engagement_rate, verified, created_at, updated_at)
           VALUES (?, 'Independent creator', 'New Follnexa creator.', ?, '[]', '<1k', 0, 0, ?, ?)`,
        ).run(sellerId, JSON.stringify([input.category]), timestamp, timestamp);
      }
    }
    audit(db, {
      actorId: sellerId,
      action: "service.created",
      entity: "service",
      entityId: id,
      metadata: { category: input.category, price: input.pricePoints },
    });
  });
  return getService(db, id);
}

export function updateService(
  db: DatabaseSync,
  serviceId: string,
  actor: { id: string; role: Role },
  input: Partial<ServiceInput> & { status?: ServiceStatus },
) {
  const row = db.prepare("SELECT seller_id FROM services WHERE id = ?").get(serviceId) as
    | { seller_id: string }
    | undefined;
  if (!row) throw new ApiError(404, "service_not_found", "Service not found.");
  if (row.seller_id !== actor.id && actor.role !== "admin") {
    throw new ApiError(403, "forbidden", "You cannot edit this service.");
  }
  const current = db.prepare("SELECT * FROM services WHERE id = ?").get(serviceId) as Record<string, unknown>;
  db.prepare(
    `UPDATE services SET title = ?, title_fa = ?, description = ?, description_fa = ?, category = ?,
       price_points = ?, delivery_days = ?, status = ?, cover_color = ?, updated_at = ? WHERE id = ?`,
  ).run(
    input.title ?? String(current.title),
    input.titleFa ?? String(current.title_fa),
    input.description ?? String(current.description),
    input.descriptionFa ?? String(current.description_fa),
    input.category ?? String(current.category),
    input.pricePoints ?? Number(current.price_points),
    input.deliveryDays ?? Number(current.delivery_days),
    input.status ?? String(current.status),
    input.coverColor ?? String(current.cover_color),
    nowIso(),
    serviceId,
  );
  audit(db, { actorId: actor.id, action: "service.updated", entity: "service", entityId: serviceId });
  return getService(db, serviceId);
}

export interface OrderRow {
  id: string;
  service_id: string;
  service_title: string;
  buyer_id: string;
  buyer_name: string;
  seller_id: string;
  seller_name: string;
  status: OrderStatus;
  price_points: number;
  fee_points: number;
  seller_earnings: number;
  brief: string;
  deadline: string | null;
  created_at: string;
  updated_at: string;
  has_review?: number;
}

const ORDER_SELECT = `
  SELECT o.*, s.title AS service_title, b.name AS buyer_name, sel.name AS seller_name,
         EXISTS(SELECT 1 FROM reviews r WHERE r.order_id = o.id) AS has_review
  FROM orders o JOIN services s ON s.id = o.service_id
  JOIN users b ON b.id = o.buyer_id JOIN users sel ON sel.id = o.seller_id
`;

function mapOrder(row: OrderRow) {
  return {
    id: row.id,
    serviceId: row.service_id,
    serviceTitle: row.service_title,
    buyerId: row.buyer_id,
    buyerName: row.buyer_name,
    sellerId: row.seller_id,
    sellerName: row.seller_name,
    status: row.status,
    pricePoints: row.price_points,
    feePoints: row.fee_points,
    sellerEarnings: row.seller_earnings,
    brief: row.brief,
    deadline: row.deadline,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    hasReview: Boolean(row.has_review),
  };
}

export function listOrders(db: DatabaseSync, userId: string, role: Role, scope: "buying" | "selling" | "all" = "all") {
  let where = "o.buyer_id = ? OR o.seller_id = ?";
  const params: string[] = [userId, userId];
  if (role === "admin" && scope === "all") {
    where = "1 = 1";
    params.length = 0;
  } else if (scope === "buying") {
    where = "o.buyer_id = ?";
    params.length = 1;
  } else if (scope === "selling") {
    where = "o.seller_id = ?";
    params.length = 1;
  }
  const rows = db
    .prepare(`${ORDER_SELECT} WHERE ${where} ORDER BY o.created_at DESC LIMIT 100`)
    .all(...params) as unknown as OrderRow[];
  return rows.map(mapOrder);
}

interface OrderDisputeRow {
  id: string;
  reason: string;
  status: string;
  resolution: string | null;
  created_at: string;
  resolved_at: string | null;
}

interface OrderReviewRow {
  id: string;
  rating: number;
  comment: string;
  created_at: string;
}

export function getOrder(db: DatabaseSync, orderId: string, actor: { id: string; role: Role }) {
  const row = db.prepare(`${ORDER_SELECT} WHERE o.id = ?`).get(orderId) as unknown as OrderRow | undefined;
  if (!row) return null;
  if (actor.role !== "admin" && row.buyer_id !== actor.id && row.seller_id !== actor.id) return null;
  const events = db
    .prepare(
      `SELECT e.id, e.from_status, e.to_status, e.note, e.created_at, u.name AS actor_name
       FROM order_events e JOIN users u ON u.id = e.actor_id WHERE e.order_id = ? ORDER BY e.created_at ASC`,
    )
    .all(orderId) as {
    id: string;
    from_status: string;
    to_status: string;
    note: string | null;
    created_at: string;
    actor_name: string;
  }[];
  const dispute = db
    .prepare("SELECT id, reason, status, resolution, created_at, resolved_at FROM disputes WHERE order_id = ? ORDER BY created_at DESC LIMIT 1")
    .get(orderId) as unknown as OrderDisputeRow | undefined;
  const review = db
    .prepare("SELECT id, rating, comment, created_at FROM reviews WHERE order_id = ?")
    .get(orderId) as unknown as OrderReviewRow | undefined;
  return {
    order: mapOrder(row),
    events: events.map((event) => ({
      id: event.id,
      fromStatus: event.from_status,
      toStatus: event.to_status,
      note: event.note,
      createdAt: event.created_at,
      actorName: event.actor_name,
    })),
    dispute: dispute
      ? {
          id: dispute.id,
          reason: dispute.reason,
          status: dispute.status,
          resolution: dispute.resolution,
          createdAt: dispute.created_at,
          resolvedAt: dispute.resolved_at,
        }
      : null,
    review: review
      ? { id: review.id, rating: review.rating, comment: review.comment, createdAt: review.created_at }
      : null,
  };
}

export function placeOrder(
  db: DatabaseSync,
  buyerId: string,
  buyerName: string,
  input: { serviceId: string; brief: string },
) {
  const service = db
    .prepare("SELECT id, seller_id, title, price_points, delivery_days, status FROM services WHERE id = ?")
    .get(input.serviceId) as
    | { id: string; seller_id: string; title: string; price_points: number; delivery_days: number; status: string }
    | undefined;
  if (!service || service.status !== "active") throw new ApiError(404, "service_unavailable", "This service is not available.");
  if (service.seller_id === buyerId) throw new ApiError(400, "own_service", "You cannot order your own service.");
  const { feePoints, sellerEarnings } = splitOrderPrice(service.price_points);
  const orderId = newId();
  const timestamp = nowIso();
  const deadline = new Date(Date.now() + service.delivery_days * 24 * 3600_000).toISOString();

  transaction(db, () => {
    const seller = db.prepare("SELECT name, status FROM users WHERE id = ?").get(service.seller_id) as
      | { name: string; status: string }
      | undefined;
    if (!seller || seller.status !== "active") throw new ApiError(409, "seller_unavailable", "This seller is not available.");
    db.prepare(
      `INSERT INTO orders
        (id, service_id, buyer_id, seller_id, status, price_points, fee_points, seller_earnings, brief, deadline, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      orderId,
      service.id,
      buyerId,
      service.seller_id,
      service.price_points,
      feePoints,
      sellerEarnings,
      input.brief,
      deadline,
      timestamp,
      timestamp,
    );
    applyPoints(db, {
      userId: buyerId,
      amount: -service.price_points,
      type: "order_spend",
      description: `Escrow for order · ${service.title}`,
      idempotencyKey: `order:${orderId}:spend`,
      referenceType: "order",
      referenceId: orderId,
      createdBy: buyerId,
    });
    db.prepare(
      `INSERT INTO order_events (id, order_id, actor_id, from_status, to_status, note, created_at)
       VALUES (?, ?, ?, 'none', 'pending', 'Order placed. Payment held in escrow.', ?)`,
    ).run(newId(), orderId, buyerId, timestamp);
    notify(db, service.seller_id, {
      type: "order",
      title: "New order received",
      body: `${buyerName} placed an order for ${service.title}.`,
      href: `/orders/${orderId}`,
    });
    audit(db, {
      actorId: buyerId,
      action: "order.placed",
      entity: "order",
      entityId: orderId,
      metadata: { serviceId: service.id, price: service.price_points, sellerId: service.seller_id },
    });
  });
  return getOrder(db, orderId, { id: buyerId, role: "member" });
}

export function actOnOrder(
  db: DatabaseSync,
  orderId: string,
  actor: { id: string; role: Role; name: string },
  action: OrderAction,
  note?: string,
) {
  return transaction(db, () => {
    const row = db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as
      | {
          id: string;
          service_id: string;
          buyer_id: string;
          seller_id: string;
          status: OrderStatus;
          price_points: number;
          seller_earnings: number;
        }
      | undefined;
    if (!row) throw new ApiError(404, "order_not_found", "Order not found.");
    const result = transitionOrder(
      { buyerId: row.buyer_id, sellerId: row.seller_id, status: row.status },
      action,
      { id: actor.id, role: actor.role },
    );
    if (!result.ok) {
      if (result.error === "forbidden") throw new ApiError(403, "forbidden", "You cannot perform this action.");
      throw new ApiError(409, "invalid_transition", "This action is not available in the current order state.");
    }
    const next = result.next!;
    const timestamp = nowIso();
    const changed = db
      .prepare("UPDATE orders SET status = ?, updated_at = ?, completed_at = ?, cancelled_at = ? WHERE id = ? AND status = ?")
      .run(
        next,
        timestamp,
        next === "completed" ? timestamp : null,
        next === "cancelled" ? timestamp : null,
        orderId,
        row.status,
      );
    if (Number(changed.changes) !== 1) throw new ApiError(409, "order_changed", "The order changed. Refresh and try again.");

    if (result.effect === "refund") {
      applyPoints(db, {
        userId: row.buyer_id,
        amount: row.price_points,
        type: "refund",
        description: `Refund for order ${orderId.slice(0, 8)}`,
        idempotencyKey: `order:${orderId}:refund`,
        referenceType: "order",
        referenceId: orderId,
        createdBy: actor.role === "admin" ? actor.id : null,
      });
    } else if (result.effect === "release") {
      applyPoints(db, {
        userId: row.seller_id,
        amount: row.seller_earnings,
        type: "order_earning",
        description: `Earnings for order ${orderId.slice(0, 8)}`,
        idempotencyKey: `order:${orderId}:earning`,
        referenceType: "order",
        referenceId: orderId,
        createdBy: actor.id,
      });
    }

    if (action === "dispute") {
      db.prepare(
        `INSERT INTO disputes (id, order_id, opened_by, reason, status, created_at)
         VALUES (?, ?, ?, ?, 'open', ?)`,
      ).run(newId(), orderId, actor.id, note?.trim() || "Dispute opened by buyer.", timestamp);
    }
    if ((action === "refund" || action === "release") && actor.role === "admin") {
      db.prepare(
        "UPDATE disputes SET status = ?, resolution = ?, resolved_by = ?, resolved_at = ? WHERE order_id = ? AND status = 'open'",
      ).run(action === "refund" ? "resolved_refund" : "resolved_release", note ?? null, actor.id, timestamp, orderId);
    }

    db.prepare(
      `INSERT INTO order_events (id, order_id, actor_id, from_status, to_status, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(newId(), orderId, actor.id, row.status, next, note ?? null, timestamp);

    const other = actor.id === row.buyer_id ? row.seller_id : row.buyer_id;
    const statusMessages: Partial<Record<OrderStatus, string>> = {
      in_progress: "The seller accepted your order.",
      delivered: "Work was delivered. Review it and release payment.",
      completed: "Order completed. Payment was released to the seller.",
      cancelled: "Order cancelled and escrow refunded.",
      disputed: "A dispute was opened and needs review.",
    };
    notify(db, other, {
      type: "order",
      title: `Order update · ${next.replace("_", " ")}`,
      body: statusMessages[next] ?? "The order status changed.",
      href: `/orders/${orderId}`,
    });
    audit(db, {
      actorId: actor.id,
      action: `order.${action}`,
      entity: "order",
      entityId: orderId,
      metadata: { from: row.status, to: next },
    });
    return getOrder(db, orderId, actor);
  });
}

export function reviewOrder(
  db: DatabaseSync,
  orderId: string,
  actorId: string,
  input: { rating: number; comment: string },
) {
  const row = db.prepare("SELECT buyer_id, seller_id, status FROM orders WHERE id = ?").get(orderId) as
    | { buyer_id: string; seller_id: string; status: OrderStatus }
    | undefined;
  if (!row) throw new ApiError(404, "order_not_found", "Order not found.");
  if (row.buyer_id !== actorId) throw new ApiError(403, "forbidden", "Only the buyer can review this order.");
  if (row.status !== "completed") throw new ApiError(409, "order_not_completed", "You can review a completed order only.");
  const existing = db.prepare("SELECT id FROM reviews WHERE order_id = ?").get(orderId);
  if (existing) throw new ApiError(409, "review_exists", "This order already has a review.");
  db.prepare("INSERT INTO reviews (id, order_id, author_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(
    newId(),
    orderId,
    actorId,
    input.rating,
    input.comment,
    nowIso(),
  );
  notify(db, row.seller_id, {
    type: "order",
    title: `New ${input.rating}-star review`,
    body: input.comment.slice(0, 120),
    href: "/orders",
  });
  audit(db, { actorId, action: "review.created", entity: "order", entityId: orderId, metadata: { rating: input.rating } });
  return { reviewed: true };
}

export function sellerStats(db: DatabaseSync, sellerId: string) {
  const row = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM orders WHERE seller_id = ? AND status IN ('pending','in_progress','delivered','disputed')) AS open_orders,
        (SELECT COUNT(*) FROM orders WHERE seller_id = ? AND status = 'completed') AS completed_orders,
        (SELECT COALESCE(SUM(seller_earnings),0) FROM orders WHERE seller_id = ? AND status = 'completed') AS earnings,
        (SELECT COUNT(*) FROM services WHERE seller_id = ? AND status = 'active') AS active_services,
        (SELECT COALESCE(AVG(r.rating),0) FROM reviews r JOIN orders o ON o.id = r.order_id JOIN services s ON s.id = o.service_id WHERE s.seller_id = ?) AS rating`,
    )
    .get(sellerId, sellerId, sellerId, sellerId, sellerId) as {
    open_orders: number;
    completed_orders: number;
    earnings: number;
    active_services: number;
    rating: number;
  };
  return {
    openOrders: row.open_orders,
    completedOrders: row.completed_orders,
    earnings: row.earnings,
    activeServices: row.active_services,
    rating: Math.round(row.rating * 10) / 10,
  };
}

export function openOrderCount(db: DatabaseSync, userId: string): number {
  const row = db
    .prepare("SELECT COUNT(*) AS count FROM orders WHERE (buyer_id = ? OR seller_id = ?) AND status IN ('pending','in_progress','delivered','disputed')")
    .get(userId, userId) as { count: number };
  return row.count;
}

export function isOpen(status: OrderStatus): boolean {
  return isOpenOrder(status);
}
