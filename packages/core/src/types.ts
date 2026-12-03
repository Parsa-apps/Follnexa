export type Locale = "fa" | "en";

export type Role = "member" | "creator" | "admin";
export type UserStatus = "active" | "suspended" | "deleted";

export type ServiceCategory =
  | "content-strategy"
  | "design"
  | "video"
  | "copywriting"
  | "campaign"
  | "analytics"
  | "consulting"
  | "partnership";

export type ServiceStatus = "draft" | "active" | "paused" | "removed";

export type OrderStatus =
  | "pending"
  | "in_progress"
  | "delivered"
  | "completed"
  | "cancelled"
  | "disputed";

export type OrderAction =
  | "accept"
  | "deliver"
  | "complete"
  | "cancel"
  | "dispute"
  | "refund"
  | "release";

export type CampaignStatus =
  | "draft"
  | "open"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "removed";

export type ApplicationStatus = "pending" | "accepted" | "rejected" | "withdrawn";
export type ContentStatus = "draft" | "scheduled" | "published" | "archived";

export type LedgerType =
  | "signup_bonus"
  | "referral_bonus"
  | "referral_join"
  | "order_spend"
  | "order_earning"
  | "refund"
  | "admin_adjustment"
  | "campaign_escrow"
  | "campaign_reward";

export interface PublicUser {
  id: string;
  name: string;
  email?: string;
  role: Role;
  status: UserStatus;
  avatarUrl: string | null;
  bio: string | null;
  city: string | null;
  pointsBalance?: number;
  referralCode?: string;
  emailVerified: boolean;
  createdAt: string;
}

export interface ServiceSummary {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerAvatarUrl: string | null;
  title: string;
  titleFa: string;
  description: string;
  descriptionFa: string;
  category: ServiceCategory;
  pricePoints: number;
  deliveryDays: number;
  status: ServiceStatus;
  coverColor: string;
  rating: number;
  reviewsCount: number;
  createdAt: string;
}

export interface OrderSummary {
  id: string;
  serviceId: string;
  serviceTitle: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  status: OrderStatus;
  pricePoints: number;
  feePoints: number;
  sellerEarnings: number;
  brief: string;
  deadline: string | null;
  createdAt: string;
  updatedAt: string;
  hasReview?: boolean;
}

export interface LedgerEntry {
  id: string;
  amount: number;
  type: LedgerType;
  description: string;
  balanceAfter: number;
  createdAt: string;
  referenceType: string | null;
  referenceId: string | null;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface CreatorProfile {
  userId: string;
  name: string;
  avatarUrl: string | null;
  headline: string;
  bio: string;
  categories: ServiceCategory[];
  portfolio: PortfolioItem[];
  followersRange: string;
  engagementRate: number;
  verified: boolean;
  city: string | null;
}

export interface PortfolioItem {
  title: string;
  url?: string;
  description?: string;
}

export interface CampaignSummary {
  id: string;
  brandId: string;
  brandName: string;
  title: string;
  description: string;
  category: ServiceCategory;
  budgetPoints: number;
  status: CampaignStatus;
  deadline: string | null;
  requirements: string;
  createdAt: string;
  applicationsCount?: number;
  hasApplied?: boolean;
}

export interface ContentItem {
  id: string;
  userId: string;
  title: string;
  body: string;
  hashtags: string;
  status: ContentStatus;
  scheduledFor: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReferralSummary {
  id: string;
  referredName: string;
  status: "pending" | "rewarded" | "flagged" | "void";
  rewardReferrer: number;
  rewardReferred: number;
  createdAt: string;
  rewardedAt: string | null;
}

export interface AdminStats {
  users: number;
  activeUsers: number;
  creators: number;
  services: number;
  activeServices: number;
  orders: number;
  openOrders: number;
  completedOrders: number;
  gmvPoints: number;
  pointsInCirculation: number;
  openDisputes: number;
  openCampaigns: number;
  pendingReferrals: number;
  signupsLast7Days: number;
  revenuePoints: number;
}
