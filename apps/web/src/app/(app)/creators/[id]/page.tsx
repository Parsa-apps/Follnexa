import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, Briefcase, ExternalLink, MapPin, Star } from "lucide-react";
import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { getCreator } from "@/server/services/creators";
import { getLocale } from "@/i18n/server";
import { bi, categoryName, statusName } from "@/lib/i18n";
import { formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { ServiceCard } from "@/components/service-card";
import { Avatar, Badge, Card, Stars, StatusBadge, buttonStyles } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function CreatorProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const locale = (await getLocale()) as Locale;
  const result = getCreator(getDb(), id);
  if (!result) notFound();
  const { profile, services, campaigns } = result;

  return (
    <>
      <PageHeader locale={locale} kicker={bi(locale, "Creator profile", "پروفایل کریتور")} title={profile.name} description={profile.headline} />
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex flex-wrap items-start gap-5">
              <Avatar name={profile.name} src={profile.avatarUrl} size="xl" />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-display text-2xl font-extrabold text-ink-950 dark:text-white">
                  {profile.name}
                  {profile.verified && <BadgeCheck className="h-5 w-5 text-jade-600 dark:text-jade-400" aria-label={bi(locale, "Verified", "تأییدشده")} />}
                </p>
                <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">{profile.headline}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-ink-500 dark:text-ink-400">
                  {profile.city && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden="true" />{profile.city}</span>}
                  <Stars rating={Number((profile as { rating?: number }).rating ?? 0)} label={bi(locale, "Rating", "امتیاز")} />
                  <span>{formatNumber(Number((profile as { completedOrders?: number }).completedOrders ?? 0), locale)} {bi(locale, "completed orders", "سفارش تکمیل‌شده")}</span>
                </div>
              </div>
            </div>
            <p className="mt-5 whitespace-pre-line text-sm leading-8 text-ink-600 dark:text-ink-300">{profile.bio}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {profile.categories.map((category) => <Badge key={category} tone="jade">{categoryName(locale, category)}</Badge>)}
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-ink-950/[0.03] p-3 text-center dark:bg-white/[0.04]">
                <p className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{profile.followersRange}</p>
                <p className="text-[0.62rem] text-ink-400">{bi(locale, "audience size", "اندازه مخاطب")}</p>
              </div>
              <div className="rounded-2xl bg-ink-950/[0.03] p-3 text-center dark:bg-white/[0.04]">
                <p className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{profile.engagementRate}%</p>
                <p className="text-[0.62rem] text-ink-400">{bi(locale, "engagement", "نرخ تعامل")}</p>
              </div>
              <div className="rounded-2xl bg-ink-950/[0.03] p-3 text-center dark:bg-white/[0.04]">
                <p className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{formatNumber(services.length, locale)}</p>
                <p className="text-[0.62rem] text-ink-400">{bi(locale, "services", "خدمت")}</p>
              </div>
            </div>
          </Card>

          <section>
            <h2 className="mb-4 font-display text-lg font-extrabold text-ink-950 dark:text-white">{bi(locale, "Services", "خدمات")}</h2>
            {services.length === 0 ? (
              <Card className="p-6 text-sm text-ink-500 dark:text-ink-400">{bi(locale, "No active services right now.", "در حال حاضر خدمت فعالی ندارد.")}</Card>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                {services.map((service) => (
                  <ServiceCard
                    key={service.id}
                    locale={locale}
                    service={{
                      id: service.id,
                      title: service.title,
                      titleFa: service.titleFa,
                      description: service.description,
                      descriptionFa: service.descriptionFa,
                      category: service.category as never,
                      pricePoints: service.pricePoints,
                      deliveryDays: service.deliveryDays,
                      coverColor: service.coverColor,
                      sellerName: profile.name,
                      rating: service.rating,
                    }}
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-950 dark:text-white">
              <Briefcase className="h-4 w-4 text-jade-600 dark:text-jade-300" aria-hidden="true" />
              {bi(locale, "Portfolio", "نمونه‌کارها")}
            </h2>
            {profile.portfolio.length === 0 ? (
              <p className="mt-3 text-xs text-ink-400">{bi(locale, "No portfolio items yet.", "هنوز نمونه‌کاری ثبت نشده است.")}</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {profile.portfolio.map((item) => (
                  <li key={item.title} className="rounded-2xl bg-ink-950/[0.03] p-3 dark:bg-white/[0.04]">
                    <p className="text-sm font-bold text-ink-900 dark:text-white">{item.title}</p>
                    {item.description && <p className="mt-1 text-xs leading-5 text-ink-500 dark:text-ink-400">{item.description}</p>}
                    {item.url && (
                      <a href={item.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-[0.65rem] font-bold text-jade-700 hover:underline dark:text-jade-300">
                        <ExternalLink className="h-3 w-3" aria-hidden="true" /> {bi(locale, "Open work", "مشاهده کار")}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-base font-extrabold text-ink-950 dark:text-white">{bi(locale, "Accepted campaigns", "کمپین‌های پذیرفته‌شده")}</h2>
            {campaigns.length === 0 ? (
              <p className="mt-3 text-xs text-ink-400">{bi(locale, "No accepted campaigns yet.", "هنوز کمپینی پذیرفته نشده است.")}</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {campaigns.map((campaign) => (
                  <li key={campaign.id} className="flex items-center justify-between gap-2 rounded-xl bg-ink-950/[0.03] px-3 py-2 dark:bg-white/[0.04]">
                    <Link href={`/campaigns/${campaign.id}`} className="truncate text-xs font-bold text-ink-800 hover:text-jade-700 dark:text-ink-100 dark:hover:text-jade-300">{campaign.title}</Link>
                    <StatusBadge status={campaign.status} label={statusName(locale, campaign.status)} />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Link href="/creators" className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full" })}>
            {bi(locale, "Browse all creators", "مشاهده همه کریتورها")}
          </Link>
        </aside>
      </div>
    </>
  );
}
