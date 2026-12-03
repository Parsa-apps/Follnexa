import type { DatabaseSync } from "node:sqlite";
import type { Role, ServiceCategory } from "@follnexa/core";
import { listOrders, sellerStats } from "./marketplace";
import { listContent } from "./studio";
import { unreadNotificationCount } from "../notify";

interface RecommendedRow {
  id: string;
  title: string;
  title_fa: string;
  category: ServiceCategory;
  price_points: number;
  cover_color: string;
  seller_name: string;
  rating: number;
}

interface CampaignRecommendationRow {
  id: string;
  title: string;
  budget_points: number;
  category: ServiceCategory;
  deadline: string | null;
  brand_name: string;
  applications: number;
}

export function dashboardData(db: DatabaseSync, user: { id: string; role: Role; pointsBalance: number }) {
  const stats = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM orders WHERE buyer_id = ? AND status IN ('pending','in_progress','delivered','disputed')) AS buying_open,
        (SELECT COUNT(*) FROM orders WHERE seller_id = ? AND status IN ('pending','in_progress','delivered','disputed')) AS selling_open,
        (SELECT COUNT(*) FROM services WHERE seller_id = ? AND status = 'active') AS services,
        (SELECT COUNT(*) FROM content_items WHERE user_id = ? AND status IN ('draft','scheduled')) AS content_open,
        (SELECT COUNT(*) FROM campaign_applications WHERE creator_id = ? AND status = 'pending') AS applications_pending`,
    )
    .get(user.id, user.id, user.id, user.id, user.id) as Record<string, number>;
  const recommended = db
    .prepare(
      `SELECT s.id, s.title, s.title_fa, s.category, s.price_points, s.cover_color, u.name AS seller_name,
              COALESCE((SELECT AVG(r.rating) FROM reviews r JOIN orders o ON o.id = r.order_id WHERE o.service_id = s.id), 0) AS rating
       FROM services s JOIN users u ON u.id = s.seller_id
       WHERE s.status = 'active' AND s.seller_id <> ?
       ORDER BY rating DESC, s.created_at DESC LIMIT 4`,
    )
    .all(user.id) as unknown as RecommendedRow[];
  const campaigns = db
    .prepare(
      `SELECT c.id, c.title, c.budget_points, c.category, c.deadline, u.name AS brand_name,
              (SELECT COUNT(*) FROM campaign_applications ca WHERE ca.campaign_id = c.id) AS applications
       FROM campaigns c JOIN users u ON u.id = c.brand_id
       WHERE c.status = 'open' ORDER BY c.created_at DESC LIMIT 3`,
    )
    .all() as unknown as CampaignRecommendationRow[];
  return {
    pointsBalance: user.pointsBalance,
    openOrders: (stats.buying_open ?? 0) + (stats.selling_open ?? 0),
    activeServices: stats.services ?? 0,
    contentOpen: stats.content_open ?? 0,
    applicationsPending: stats.applications_pending ?? 0,
    unreadNotifications: unreadNotificationCount(db, user.id),
    recentOrders: listOrders(db, user.id, user.role, "all").slice(0, 4),
    sellerStats: user.role === "creator" || user.role === "admin" ? sellerStats(db, user.id) : null,
    drafts: listContent(db, user.id).slice(0, 3),
    recommended: recommended.map((row) => ({
      id: row.id,
      title: row.title,
      titleFa: row.title_fa,
      category: row.category,
      pricePoints: row.price_points,
      coverColor: row.cover_color,
      sellerName: row.seller_name,
      rating: Math.round(Number(row.rating) * 10) / 10,
    })),
    campaigns: campaigns.map((row) => ({
      id: row.id,
      title: row.title,
      budgetPoints: row.budget_points,
      category: row.category,
      deadline: row.deadline,
      brandName: row.brand_name,
      applications: row.applications,
    })),
  };
}
