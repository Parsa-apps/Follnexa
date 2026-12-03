import { z } from "zod";
import {
  MAX_SERVICE_PRICE,
  MIN_SERVICE_PRICE,
  isValidPointAmount,
  MAX_ADMIN_ADJUSTMENT,
} from "./points";

export const SERVICE_CATEGORIES = [
  "content-strategy",
  "design",
  "video",
  "copywriting",
  "campaign",
  "analytics",
  "consulting",
  "partnership",
] as const;

export const categorySchema = z.enum(SERVICE_CATEGORIES);

export const localeSchema = z.enum(["fa", "en"]);

const email = z
  .string()
  .trim()
  .min(5)
  .max(254)
  .email()
  .transform((value) => value.toLowerCase());

const password = z
  .string()
  .min(8, "password_too_short")
  .max(72, "password_too_long")
  .regex(/[A-Za-z]/, "password_needs_letter")
  .regex(/[0-9]/, "password_needs_number");

const displayName = z.string().trim().min(2).max(60);

export const registerSchema = z.object({
  name: displayName,
  email,
  password,
  referralCode: z.string().trim().max(12).optional(),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(72),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  token: z.string().min(20).max(200),
  password,
});

export const profileSchema = z.object({
  name: displayName.optional(),
  bio: z.string().trim().max(500).optional(),
  city: z.string().trim().max(80).optional(),
});

const portfolioItemSchema = z.object({
  title: z.string().trim().min(1).max(120),
  url: z.string().trim().url().max(500).optional().or(z.literal("")),
  description: z.string().trim().max(300).optional(),
});

export const creatorProfileSchema = z.object({
  headline: z.string().trim().min(3).max(120),
  bio: z.string().trim().min(10).max(1200),
  categories: z.array(categorySchema).min(1).max(4),
  portfolio: z.array(portfolioItemSchema).max(8).default([]),
  followersRange: z.enum(["<1k", "1k-10k", "10k-50k", "50k-200k", "200k+"]),
  engagementRate: z.number().min(0).max(100),
});

export const serviceSchema = z.object({
  title: z.string().trim().min(4).max(120),
  titleFa: z.string().trim().min(2).max(120),
  description: z.string().trim().min(20).max(3000),
  descriptionFa: z.string().trim().min(10).max(3000),
  category: categorySchema,
  pricePoints: z
    .number()
    .int()
    .min(MIN_SERVICE_PRICE)
    .max(MAX_SERVICE_PRICE),
  deliveryDays: z.number().int().min(1).max(60),
  coverColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#0FA37F"),
});

export const orderSchema = z.object({
  serviceId: z.string().uuid(),
  brief: z.string().trim().min(20).max(2000),
});

export const orderActionSchema = z.object({
  action: z.enum(["accept", "deliver", "complete", "cancel", "dispute", "refund", "release"]),
  note: z.string().trim().max(500).optional(),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(1000),
});

export const disputeSchema = z.object({
  reason: z.string().trim().min(20).max(1500),
});

export const campaignSchema = z.object({
  title: z.string().trim().min(5).max(140),
  description: z.string().trim().min(30).max(3000),
  category: categorySchema,
  budgetPoints: z.number().int().min(100).max(100_000),
  deadline: z.string().date().optional(),
  requirements: z.string().trim().min(10).max(1500),
});

export const campaignApplicationSchema = z.object({
  message: z.string().trim().min(20).max(1000),
});

export const campaignUpdateSchema = z.object({
  note: z.string().trim().min(3).max(1000),
  progress: z.number().int().min(0).max(100),
});

export const contentSchema = z.object({
  title: z.string().trim().min(2).max(140),
  body: z.string().trim().max(5000),
  hashtags: z.string().trim().max(500).default(""),
  status: z.enum(["draft", "scheduled", "published", "archived"]).default("draft"),
  scheduledFor: z.string().datetime({ offset: true }).optional().or(z.literal("")),
});

export const ideasSchema = z.object({
  niche: z.string().trim().min(2).max(80),
  audience: z.string().trim().min(2).max(120),
  goal: z.enum(["reach", "engagement", "leads", "sales", "authority"]),
  platform: z.enum(["instagram", "tiktok", "linkedin", "youtube", "general"]).default("instagram"),
  tone: z.enum(["friendly", "professional", "bold", "educational"]).default("friendly"),
  locale: localeSchema.default("en"),
});

export const adminAdjustPointsSchema = z.object({
  userId: z.string().uuid(),
  amount: z
    .number()
    .int()
    .refine((value) => isValidPointAmount(value, MAX_ADMIN_ADJUSTMENT), "invalid_amount"),
  reason: z.string().trim().min(5).max(500),
});

export const adminUserUpdateSchema = z.object({
  role: z.enum(["member", "creator", "admin"]).optional(),
  status: z.enum(["active", "suspended"]).optional(),
});

export const adminSettingsSchema = z.record(z.string().max(60), z.string().max(500));

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
  q: z.string().trim().max(100).optional(),
  category: categorySchema.optional(),
  sort: z.enum(["newest", "price-asc", "price-desc", "rating"]).default("newest"),
});

export const notificationPreferencesSchema = z.object({
  orders: z.boolean(),
  campaigns: z.boolean(),
  marketing: z.boolean(),
  account: z.boolean(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type ServiceInput = z.infer<typeof serviceSchema>;
export type OrderInput = z.infer<typeof orderSchema>;
export type CampaignInput = z.infer<typeof campaignSchema>;
export type ContentInput = z.infer<typeof contentSchema>;
export type IdeasInput = z.infer<typeof ideasSchema>;

export function flattenZodError(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
