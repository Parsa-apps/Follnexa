import Link from "next/link";
import {
  BadgeCheck,
  BarChart3,
  Handshake,
  Megaphone,
  Palette,
  PenLine,
  Search,
  Video,
  type LucideIcon,
} from "lucide-react";
import type { Locale, ServiceCategory } from "@follnexa/core";
import { t } from "@/i18n/messages";
import { formatNumber } from "@/lib/format";
import { Badge, Card, Stars } from "./ui";

export const CATEGORY_ICONS: Record<ServiceCategory, LucideIcon> = {
  "content-strategy": Search,
  design: Palette,
  video: Video,
  copywriting: PenLine,
  campaign: Megaphone,
  analytics: BarChart3,
  consulting: BadgeCheck,
  partnership: Handshake,
};

export function categoryLabel(locale: Locale, category: ServiceCategory): string {
  return t(locale, `category.${category}` as never);
}

export function ServiceCard({
  locale,
  service,
  compact = false,
}: {
  locale: Locale;
  service: {
    id: string;
    title: string;
    titleFa: string;
    category: ServiceCategory;
    pricePoints: number;
    deliveryDays?: number;
    sellerName: string;
    rating: number;
    reviewsCount?: number;
    coverColor: string;
    description?: string;
    descriptionFa?: string;
  };
  compact?: boolean;
}) {
  const Icon = CATEGORY_ICONS[service.category];
  const title = locale === "fa" ? service.titleFa : service.title;
  const description = locale === "fa" ? service.descriptionFa : service.description;
  return (
    <Card as="article" interactive className="group flex h-full flex-col overflow-hidden">
      <Link href={`/marketplace/${service.id}`} className="focus-ring block flex-1">
        <div
          className="relative flex h-36 items-end p-5"
          style={{ background: `linear-gradient(135deg, ${service.coverColor} 0%, #0C1725 130%)` }}
        >
          <div className="absolute inset-0 opacity-20 pattern-dots" />
          <div className="relative flex w-full items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[0.65rem] font-bold uppercase tracking-wider text-white backdrop-blur">
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {categoryLabel(locale, service.category)}
            </span>
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white backdrop-blur">
              {formatNumber(service.pricePoints, locale)} {t(locale, "common.pointsUnit")}
            </span>
          </div>
        </div>
        <div className="space-y-3 p-5">
          <div className="flex items-center justify-between gap-2">
            <Stars rating={service.rating} count={service.reviewsCount} label={t(locale, "common.rating")} />
            {service.deliveryDays && (
              <span className="text-[0.68rem] font-medium text-ink-400">
                {formatNumber(service.deliveryDays, locale)} {t(locale, "common.days")}
              </span>
            )}
          </div>
          <h3 className="line-clamp-2 font-display text-base font-extrabold leading-snug text-ink-950 transition group-hover:text-jade-700 dark:text-white dark:group-hover:text-jade-300">
            {title}
          </h3>
          {!compact && description && (
            <p className="line-clamp-2 text-xs leading-6 text-ink-500 dark:text-ink-400">{description}</p>
          )}
          <div className="flex items-center justify-between border-t border-ink-950/[0.06] pt-3 text-xs dark:border-white/[0.08]">
            <span className="font-semibold text-ink-600 dark:text-ink-300">{service.sellerName}</span>
            <span className="inline-flex items-center gap-1 font-bold text-jade-700 dark:text-jade-300">
              {locale === "fa" ? "مشاهده" : "View"}
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
        </div>
      </Link>
    </Card>
  );
}

export function CampaignCard({
  locale,
  campaign,
}: {
  locale: Locale;
  campaign: {
    id: string;
    title: string;
    description: string;
    category: ServiceCategory;
    budgetPoints: number;
    deadline: string | null;
    brandName: string;
    applicationsCount?: number;
  };
}) {
  const Icon = CATEGORY_ICONS[campaign.category];
  return (
    <Card as="article" className="group p-5 transition hover:shadow-lift">
      <Link href={`/campaigns/${campaign.id}`} className="focus-ring block">
        <div className="mb-3 flex items-center justify-between gap-2">
          <Badge tone="jade">
            <Icon className="h-3 w-3" aria-hidden="true" />
            {categoryLabel(locale, campaign.category)}
          </Badge>
          <span className="text-xs font-bold text-sand-700 dark:text-sand-300">
            {formatNumber(campaign.budgetPoints, locale)} {t(locale, "common.pointsUnit")}
          </span>
        </div>
        <h3 className="font-display text-base font-extrabold text-ink-950 group-hover:text-jade-700 dark:text-white dark:group-hover:text-jade-300">
          {campaign.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-xs leading-6 text-ink-500 dark:text-ink-400">{campaign.description}</p>
        <div className="mt-4 flex items-center justify-between text-xs text-ink-500 dark:text-ink-400">
          <span>{campaign.brandName}</span>
          <span>
            {campaign.applicationsCount ?? 0} {locale === "fa" ? "درخواست" : "applications"}
          </span>
        </div>
      </Link>
    </Card>
  );
}
