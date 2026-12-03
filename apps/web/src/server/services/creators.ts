import type { DatabaseSync } from "node:sqlite";
import type { CreatorProfile, ServiceCategory } from "@follnexa/core";
import { ApiError } from "../http";
import { audit } from "../audit";
import { nowIso, transaction } from "../util";

interface CreatorRow {
  user_id: string;
  name: string;
  avatar_url: string | null;
  city: string | null;
  headline: string;
  bio: string;
  categories: string;
  portfolio: string;
  followers_range: string;
  engagement_rate: number;
  verified: number;
  rating: number;
  completed_orders: number;
  services_count: number;
}

function mapCreator(row: CreatorRow): CreatorProfile {
  return {
    userId: row.user_id,
    name: row.name,
    avatarUrl: row.avatar_url,
    headline: row.headline,
    bio: row.bio,
    categories: JSON.parse(row.categories) as ServiceCategory[],
    portfolio: JSON.parse(row.portfolio || "[]"),
    followersRange: row.followers_range,
    engagementRate: row.engagement_rate,
    verified: Boolean(row.verified),
    city: row.city,
  };
}

const CREATOR_SELECT = `
  SELECT u.id AS user_id, u.name, u.avatar_url, u.city, cp.headline, cp.bio, cp.categories,
         cp.portfolio, cp.followers_range, cp.engagement_rate, cp.verified,
         COALESCE((SELECT AVG(r.rating) FROM reviews r JOIN orders o ON o.id = r.order_id JOIN services s ON s.id = o.service_id WHERE s.seller_id = u.id), 0) AS rating,
         (SELECT COUNT(*) FROM orders o WHERE o.seller_id = u.id AND o.status = 'completed') AS completed_orders,
         (SELECT COUNT(*) FROM services s WHERE s.seller_id = u.id AND s.status = 'active') AS services_count
  FROM users u JOIN creator_profiles cp ON cp.user_id = u.id
  WHERE u.status = 'active'
`;

export function listCreators(
  db: DatabaseSync,
  query: { q?: string; category?: ServiceCategory; page: number; pageSize: number },
) {
  const where: string[] = ["u.status = 'active'"];
  const params: (string | number)[] = [];
  if (query.q) {
    const pattern = `%${query.q.replace(/[\\%_]/g, (match) => `\\${match}`)}%`;
    where.push("(u.name LIKE ? ESCAPE '\\' OR cp.headline LIKE ? ESCAPE '\\' OR cp.bio LIKE ? ESCAPE '\\')");
    params.push(pattern, pattern, pattern);
  }
  if (query.category) {
    where.push("cp.categories LIKE ?");
    params.push(`%${query.category}%`);
  }
  const whereSql = where.join(" AND ");
  const total = db
    .prepare(
      `SELECT COUNT(*) AS count FROM users u JOIN creator_profiles cp ON cp.user_id = u.id WHERE ${whereSql}`,
    )
    .get(...params) as { count: number };
  const rows = db
    .prepare(
      `${CREATOR_SELECT} AND ${whereSql} ORDER BY cp.verified DESC, rating DESC, completed_orders DESC LIMIT ? OFFSET ?`,
    )
    .all(...params, query.pageSize, (query.page - 1) * query.pageSize) as unknown as CreatorRow[];
  return {
    items: rows.map((row) => ({ ...mapCreator(row), rating: Math.round(row.rating * 10) / 10, completedOrders: row.completed_orders, servicesCount: row.services_count })),
    total: total.count,
    page: query.page,
    pageSize: query.pageSize,
    pages: Math.max(1, Math.ceil(total.count / query.pageSize)),
  };
}

interface CreatorServiceRow {
  id: string;
  title: string;
  title_fa: string;
  description: string;
  description_fa: string;
  category: ServiceCategory;
  price_points: number;
  delivery_days: number;
  cover_color: string;
  rating: number;
}

export function getCreator(db: DatabaseSync, userId: string) {
  const row = db.prepare(`${CREATOR_SELECT} AND u.id = ?`).get(userId) as unknown as CreatorRow | undefined;
  if (!row) return null;
  const services = db
    .prepare(
      `SELECT s.id, s.title, s.title_fa, s.description, s.description_fa, s.category, s.price_points, s.delivery_days, s.cover_color,
              COALESCE((SELECT AVG(r.rating) FROM reviews r JOIN orders o ON o.id = r.order_id WHERE o.service_id = s.id), 0) AS rating
       FROM services s WHERE s.seller_id = ? AND s.status = 'active' ORDER BY s.created_at DESC LIMIT 12`,
    )
    .all(userId) as unknown as CreatorServiceRow[];
  const campaigns = db
    .prepare(
      `SELECT c.id, c.title, c.status FROM campaigns c
       JOIN campaign_applications ca ON ca.campaign_id = c.id
       WHERE ca.creator_id = ? AND ca.status = 'accepted' ORDER BY c.created_at DESC LIMIT 6`,
    )
    .all(userId) as { id: string; title: string; status: string }[];
  return {
    profile: { ...mapCreator(row), rating: Math.round(row.rating * 10) / 10, completedOrders: row.completed_orders },
    services: services.map((service) => ({
      id: service.id,
      title: service.title,
      titleFa: service.title_fa,
      description: service.description,
      descriptionFa: service.description_fa,
      category: service.category,
      pricePoints: service.price_points,
      deliveryDays: service.delivery_days,
      coverColor: service.cover_color,
      rating: Math.round(Number(service.rating) * 10) / 10,
    })),
    campaigns,
  };
}

export function upsertCreatorProfile(
  db: DatabaseSync,
  userId: string,
  input: {
    headline: string;
    bio: string;
    categories: ServiceCategory[];
    portfolio: { title: string; url?: string; description?: string }[];
    followersRange: string;
    engagementRate: number;
  },
) {
  const timestamp = nowIso();
  transaction(db, () => {
    const exists = db.prepare("SELECT user_id FROM creator_profiles WHERE user_id = ?").get(userId);
    if (exists) {
      db.prepare(
        `UPDATE creator_profiles SET headline = ?, bio = ?, categories = ?, portfolio = ?, followers_range = ?,
           engagement_rate = ?, updated_at = ? WHERE user_id = ?`,
      ).run(
        input.headline,
        input.bio,
        JSON.stringify(input.categories),
        JSON.stringify(input.portfolio.filter((item) => item.title.trim())),
        input.followersRange,
        input.engagementRate,
        timestamp,
        userId,
      );
    } else {
      db.prepare(
        `INSERT INTO creator_profiles
          (user_id, headline, bio, categories, portfolio, followers_range, engagement_rate, verified, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      ).run(
        userId,
        input.headline,
        input.bio,
        JSON.stringify(input.categories),
        JSON.stringify(input.portfolio.filter((item) => item.title.trim())),
        input.followersRange,
        input.engagementRate,
        timestamp,
        timestamp,
      );
    }
    db.prepare("UPDATE users SET role = 'creator', bio = ?, updated_at = ? WHERE id = ? AND role = 'member'").run(
      input.bio,
      timestamp,
      userId,
    );
    audit(db, { actorId: userId, action: "creator.profile.updated", entity: "creator_profile", entityId: userId });
  });
  return getCreator(db, userId);
}
