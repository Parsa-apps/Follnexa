import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BadgeCheck, CalendarClock, Coins, ExternalLink, MessageSquare, Pencil, ShieldCheck, Star } from "lucide-react";
import type { Locale, ServiceCategory } from "@follnexa/core";
import { getDb } from "@/server/db";
import { getSessionUser } from "@/server/auth";
import { getService } from "@/server/services/marketplace";
import { getLocale } from "@/i18n/server";
import { bi, categoryName } from "@/lib/i18n";
import { formatDate, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { OrderForm } from "@/components/forms/market-forms";
import { Avatar, Badge, Card, Stars, buttonStyles } from "@/components/ui";
import { GuestCallout } from "@/components/page-header";

export const dynamic = "force-dynamic";

export default async function ServiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [locale, user] = await Promise.all([getLocale(), getSessionUser()]);
  const result = getService(getDb(), id);
  if (!result) notFound();
  const { service, seller, reviews } = result;
  const isOwner = user?.id === service.sellerId;
  const title = locale === "fa" ? service.titleFa : service.title;
  const description = locale === "fa" ? service.descriptionFa : service.description;
  const Arrow = locale === "fa" ? ArrowLeft : ArrowRight;

  return (
    <>
      <PageHeader
        locale={locale as Locale}
        kicker={categoryName(locale as Locale, service.category)}
        title={title}
        description={bi(locale as Locale, "Transparent price, clear delivery window and escrow protection.", "قیمت شفاف، زمان تحویل مشخص و پرداخت امانی.")}
        actions={
          isOwner ? (
            <Link href={`/marketplace/${service.id}/edit`} className={buttonStyles({ variant: "secondary", size: "sm" })}>
              <Pencil className="h-4 w-4" aria-hidden="true" />
              {bi(locale as Locale, "Edit service", "ویرایش خدمت")}
            </Link>
          ) : null
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <div
            className="relative flex min-h-56 items-end overflow-hidden rounded-3xl p-6 text-white shadow-soft"
            style={{ background: `linear-gradient(135deg, ${service.coverColor} 0%, #0C1725 135%)` }}
          >
            <div className="absolute inset-0 opacity-20 pattern-dots" />
            <div className="relative flex w-full flex-wrap items-end justify-between gap-4">
              <div>
                <Badge tone="sand">{categoryName(locale as Locale, service.category)}</Badge>
                <p className="mt-3 max-w-xl font-display text-2xl font-extrabold">{title}</p>
              </div>
              <div className="rounded-2xl bg-white/15 px-4 py-3 text-end backdrop-blur">
                <p className="text-[0.62rem] font-bold uppercase tracking-widest text-white/70">{bi(locale as Locale, "Price", "قیمت")}</p>
                <p className="font-display text-2xl font-extrabold">{formatNumber(service.pricePoints, locale as Locale)}</p>
                <p className="text-[0.65rem] text-white/80">{bi(locale as Locale, "points", "امتیاز")}</p>
              </div>
            </div>
          </div>

          <Card className="p-6">
            <h2 className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{bi(locale as Locale, "About this service", "درباره این خدمت")}</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-8 text-ink-600 dark:text-ink-300">{description}</p>
            <div className="mt-5 flex flex-wrap gap-2 text-xs">
              <Badge tone="jade"><CalendarClock className="h-3.5 w-3.5" aria-hidden="true" /> {formatNumber(service.deliveryDays, locale as Locale)} {bi(locale as Locale, "days delivery", "روز تحویل")}</Badge>
              <Badge tone="blue"><Star className="h-3.5 w-3.5" aria-hidden="true" /> {service.rating > 0 ? service.rating.toFixed(1) : "—"} {bi(locale as Locale, "rating", "امتیاز")}</Badge>
              <Badge tone="sand">{service.reviewsCount} {bi(locale as Locale, "reviews", "نظر")}</Badge>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{bi(locale as Locale, "Reviews from completed orders", "نظرهای سفارش‌های تکمیل‌شده")}</h2>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-sand-700 dark:text-sand-300">
                <Star className="h-4 w-4 fill-current" aria-hidden="true" /> {service.rating > 0 ? service.rating.toFixed(1) : "—"}
              </span>
            </div>
            <p className="mt-1 text-xs text-ink-400">{bi(locale as Locale, "Only buyers with a real completed order can review. No fabricated testimonials.", "فقط خریدار دارای سفارش واقعی می‌تواند نظر ثبت کند. بدون نظر ساختگی.")}</p>
            {reviews.length === 0 ? (
              <p className="mt-6 rounded-2xl border border-dashed border-ink-300/60 p-6 text-center text-sm text-ink-500 dark:border-white/10 dark:text-ink-400">
                {bi(locale as Locale, "No reviews yet. This service is new.", "هنوز نظری ثبت نشده است. این خدمت تازه است.")}
              </p>
            ) : (
              <ul className="mt-5 space-y-4">
                {reviews.map((review) => (
                  <li key={review.id} className="rounded-2xl bg-ink-950/[0.02] p-4 dark:bg-white/[0.03]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Avatar name={review.authorName} src={review.authorAvatarUrl} size="xs" />
                        <span className="text-xs font-bold text-ink-800 dark:text-ink-100">{review.authorName}</span>
                      </div>
                      <Stars rating={review.rating} />
                    </div>
                    <p className="mt-2 text-sm leading-7 text-ink-600 dark:text-ink-300">{review.comment}</p>
                    <p className="mt-2 text-[0.65rem] text-ink-400">{formatDate(review.createdAt, locale as Locale)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          {seller && (
            <Card className="p-5">
              <div className="flex items-center gap-3">
                <Avatar name={seller.name} src={seller.avatarUrl} size="lg" />
                <div className="min-w-0">
                  <p className="flex items-center gap-1 truncate font-display text-base font-extrabold text-ink-950 dark:text-white">
                    {seller.name}
                    {seller.verified && <BadgeCheck className="h-4 w-4 text-jade-600 dark:text-jade-400" aria-label={bi(locale as Locale, "Verified", "تأییدشده")} />}
                  </p>
                  <p className="truncate text-xs text-ink-500 dark:text-ink-400">{seller.headline ?? bi(locale as Locale, "Follnexa creator", "کریتور فالنکسا")}</p>
                  <p className="mt-1 text-[0.65rem] text-ink-400">{seller.city ?? ""}</p>
                </div>
              </div>
              <p className="mt-3 line-clamp-3 text-xs leading-6 text-ink-500 dark:text-ink-400">{seller.bio}</p>
              <div className="mt-4 grid grid-cols-2 gap-2 text-center">
                <div className="rounded-xl bg-ink-950/[0.04] p-2.5 dark:bg-white/[0.05]">
                  <p className="font-display text-sm font-extrabold text-ink-950 dark:text-white">{seller.followersRange ?? "—"}</p>
                  <p className="text-[0.6rem] text-ink-400">{bi(locale as Locale, "audience", "مخاطب")}</p>
                </div>
                <div className="rounded-xl bg-ink-950/[0.04] p-2.5 dark:bg-white/[0.05]">
                  <p className="font-display text-sm font-extrabold text-ink-950 dark:text-white">{seller.engagementRate ? `${seller.engagementRate}%` : "—"}</p>
                  <p className="text-[0.6rem] text-ink-400">{bi(locale as Locale, "engagement", "تعامل")}</p>
                </div>
              </div>
              <Link href={`/creators/${seller.id}`} className={buttonStyles({ variant: "secondary", size: "sm", className: "mt-4 w-full" })}>
                {bi(locale as Locale, "View full profile", "مشاهده پروفایل کامل")}
                <Arrow className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Card>
          )}

          <Card className="p-5">
            <h2 className="font-display text-lg font-extrabold text-ink-950 dark:text-white">
              {isOwner ? bi(locale as Locale, "Your service", "خدمت شما") : bi(locale as Locale, "Order this service", "سفارش این خدمت")}
            </h2>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-500 dark:text-ink-400">
              <ShieldCheck className="h-3.5 w-3.5 text-jade-600 dark:text-jade-300" aria-hidden="true" />
              {bi(locale as Locale, "Escrow protected", "با پرداخت امانی")}
            </p>
            <div className="mt-4">
              {!user ? (
                <GuestCallout
                  locale={locale as Locale}
                  title={bi(locale as Locale, "Sign in to order", "برای سفارش وارد شوید")}
                  body={bi(locale as Locale, "Your points and order history stay protected in your account.", "امتیازها و تاریخچه سفارش‌های شما در حساب‌تان محفوظ می‌ماند.")}
                  cta={
                    <div className="flex gap-2">
                      <Link href={`/login?next=/marketplace/${service.id}`} className={buttonStyles({ size: "sm" })}>{bi(locale as Locale, "Sign in", "ورود")}</Link>
                      <Link href="/register" className={buttonStyles({ variant: "secondary", size: "sm" })}>{bi(locale as Locale, "Create account", "ساخت حساب")}</Link>
                    </div>
                  }
                />
              ) : (
                <OrderForm locale={locale as Locale} serviceId={service.id} pricePoints={service.pricePoints} balance={user.pointsBalance} isOwner={isOwner} />
              )}
            </div>
          </Card>

          <div className="rounded-2xl border border-ink-950/[0.06] bg-white/50 p-4 text-[0.68rem] leading-5 text-ink-500 dark:border-white/[0.07] dark:bg-white/[0.02] dark:text-ink-400">
            <p className="flex items-start gap-2">
              <Coins className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {bi(locale as Locale, "Follnexa never sells followers, likes or automated engagement. If a seller offers that, report it.", "فالنکسا هرگز فالوور، لایک یا تعامل خودکار نمی‌فروشد. اگر فروشنده‌ای چنین پیشنهادی داد، گزارش دهید.")}
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
