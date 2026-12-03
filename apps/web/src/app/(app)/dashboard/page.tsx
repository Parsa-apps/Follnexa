import Link from "next/link";
import {
  ArrowRight,
  Bell,
  ClipboardList,
  Coins,
  Megaphone,
  PenLine,
  Sparkles,
  Store,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { requirePageUser } from "@/lib/page-auth";
import { dashboardData } from "@/server/services/dashboard";
import { getLocale } from "@/i18n/server";
import { bi, categoryName, statusName } from "@/lib/i18n";
import { formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { ServiceCard } from "@/components/service-card";
import { Avatar, Badge, Card, EmptyState, SectionHeading, StatCard, StatusBadge, buttonStyles } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const [locale, user] = await Promise.all([getLocale(), requirePageUser("/dashboard")]);
  const l = locale as Locale;
  const data = dashboardData(getDb(), { id: user.id, role: user.role, pointsBalance: user.pointsBalance });
  const greeting = bi(l, "Welcome back", "خوش آمدید");
  const firstName = user.name.split(/\s+/)[0] ?? user.name;

  return (
    <>
      <PageHeader
        locale={l}
        kicker={`${greeting}, ${firstName}`}
        title={bi(l, "Your growth workspace", "فضای رشد شما")}
        description={bi(
          l,
          "Track orders, publish services, plan content and join brand campaigns — all backed by a real, escrow-protected economy.",
          "سفارش‌ها را پیگیری کنید، خدمت منتشر کنید، محتوا برنامه‌ریزی کنید و به کمپین‌های برند بپیوندید — با اقتصاد واقعی و پرداخت امانی.",
        )}
        actions={
          <>
            <Link href="/marketplace" className={buttonStyles({ variant: "secondary", size: "sm" })}>
              <Store className="h-4 w-4" aria-hidden="true" />
              {bi(l, "Explore marketplace", "مشاهده بازار")}
            </Link>
            <Link href="/studio" className={buttonStyles({ size: "sm" })}>
              <PenLine className="h-4 w-4" aria-hidden="true" />
              {bi(l, "Open studio", "ورود به استودیو")}
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={bi(l, "Points balance", "موجودی امتیاز")}
          value={formatNumber(data.pointsBalance, l)}
          hint={bi(l, "Spend on services, earn by delivering.", "صرف خدمت کنید و با تحویل کار امتیاز بگیرید.")}
          icon={<Wallet className="h-5 w-5" aria-hidden="true" />}
          tone="jade"
        />
        <StatCard
          label={bi(l, "Open orders", "سفارش‌های باز")}
          value={formatNumber(data.openOrders, l)}
          hint={bi(l, "Buying and selling in progress.", "خرید و فروش در جریان.")}
          icon={<ClipboardList className="h-5 w-5" aria-hidden="true" />}
          tone="blue"
        />
        <StatCard
          label={bi(l, "Active services", "خدمات فعال")}
          value={formatNumber(data.activeServices, l)}
          hint={bi(l, "Visible to marketplace buyers.", "قابل مشاهده برای خریداران.")}
          icon={<Store className="h-5 w-5" aria-hidden="true" />}
          tone="sand"
        />
        <StatCard
          label={bi(l, "Content in progress", "محتوای در جریان")}
          value={formatNumber(data.contentOpen, l)}
          hint={bi(l, "Drafts and scheduled posts.", "پیش‌نویس‌ها و پست‌های زمان‌بندی‌شده.")}
          icon={<Sparkles className="h-5 w-5" aria-hidden="true" />}
          tone="violet"
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-6">
          <section>
            <SectionHeading
              title={bi(l, "Recent orders", "آخرین سفارش‌ها")}
              description={bi(l, "Every order is tied to a real service and protected by escrow.", "هر سفارش به یک خدمت واقعی متصل و با پرداخت امانی محافظت می‌شود.")}
              action={
                <Link href="/orders" className="text-xs font-bold text-jade-700 hover:underline dark:text-jade-300">
                  {bi(l, "View all", "مشاهده همه")}
                </Link>
              }
            />
            {data.recentOrders.length === 0 ? (
              <EmptyState
                icon={<ClipboardList className="h-5 w-5" aria-hidden="true" />}
                title={bi(l, "No orders yet", "هنوز سفارشی نیست")}
                description={bi(l, "Order a service or publish your own to get started.", "یک خدمت سفارش دهید یا خدمت خود را منتشر کنید.")}
                action={<Link href="/marketplace" className={buttonStyles({ size: "sm" })}>{bi(l, "Browse services", "مشاهده خدمات")}</Link>}
              />
            ) : (
              <ul className="space-y-3">
                {data.recentOrders.map((order) => {
                  const selling = order.sellerId === user.id;
                  return (
                    <li key={order.id}>
                      <Link
                        href={`/orders/${order.id}`}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-ink-950/[0.06] bg-white/85 p-4 transition hover:border-jade-500/40 hover:shadow-soft dark:border-white/[0.07] dark:bg-ink-900/70"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar name={selling ? order.buyerName : order.sellerName} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-ink-900 dark:text-white">{order.serviceTitle}</p>
                            <p className="text-[0.68rem] text-ink-400">
                              {selling ? bi(l, "Selling to", "فروش به") : bi(l, "Buying from", "خرید از")} {selling ? order.buyerName : order.sellerName}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-extrabold text-ink-800 dark:text-ink-100">{formatNumber(order.pricePoints, l)}</span>
                          <StatusBadge status={order.status} label={statusName(l, order.status)} />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section>
            <SectionHeading
              title={bi(l, "Recommended services", "خدمات پیشنهادی")}
              description={bi(l, "Top rated specialists on Follnexa.", "متخصصان برتر فالنکسا.")}
              action={
                <Link href="/marketplace" className="text-xs font-bold text-jade-700 hover:underline dark:text-jade-300">
                  {bi(l, "Marketplace", "بازار")}
                </Link>
              }
            />
            {data.recommended.length === 0 ? (
              <Card className="p-6 text-sm text-ink-500 dark:text-ink-400">{bi(l, "No services published yet.", "هنوز خدمتی منتشر نشده است.")}</Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {data.recommended.map((service) => (
                  <ServiceCard
                    key={service.id}
                    locale={l}
                    service={{
                      id: service.id,
                      title: service.title,
                      titleFa: service.titleFa,
                      description: "",
                      descriptionFa: "",
                      category: service.category,
                      pricePoints: service.pricePoints,
                      deliveryDays: 0,
                      coverColor: service.coverColor,
                      sellerName: service.sellerName,
                      rating: service.rating,
                    }}
                  />
                ))}
              </div>
            )}
          </section>

          <section>
            <SectionHeading
              title={bi(l, "Open campaigns", "کمپین‌های باز")}
              description={bi(l, "Brands looking for legitimate creator collaboration.", "برندهایی که به دنبال همکاری واقعی با کریتورها هستند.")}
              action={
                <Link href="/campaigns" className="text-xs font-bold text-jade-700 hover:underline dark:text-jade-300">
                  {bi(l, "All campaigns", "همه کمپین‌ها")}
                </Link>
              }
            />
            {data.campaigns.length === 0 ? (
              <Card className="p-6 text-sm text-ink-500 dark:text-ink-400">{bi(l, "No open campaigns right now.", "در حال حاضر کمپین بازی وجود ندارد.")}</Card>
            ) : (
              <ul className="space-y-3">
                {data.campaigns.map((campaign) => (
                  <li key={campaign.id}>
                    <Link
                      href={`/campaigns/${campaign.id}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-ink-950/[0.06] bg-white/85 p-4 transition hover:border-jade-500/40 hover:shadow-soft dark:border-white/[0.07] dark:bg-ink-900/70"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-ink-900 dark:text-white">{campaign.title}</p>
                        <p className="text-[0.68rem] text-ink-400">
                          {campaign.brandName} · {categoryName(l, campaign.category)} · {campaign.applications} {bi(l, "applications", "درخواست")}
                        </p>
                      </div>
                      <Badge tone="sand">
                        <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatNumber(campaign.budgetPoints, l)} {bi(l, "points", "امتیاز")}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          {data.sellerStats && (
            <Card className="p-5">
              <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-950 dark:text-white">
                <TrendingUp className="h-4 w-4 text-jade-600 dark:text-jade-300" aria-hidden="true" />
                {bi(l, "Seller performance", "عملکرد فروشنده")}
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3 text-center">
                <div className="rounded-2xl bg-jade-50 p-3 dark:bg-jade-500/10">
                  <p className="font-display text-xl font-extrabold text-jade-800 dark:text-jade-200">{formatNumber(data.sellerStats.earnings, l)}</p>
                  <p className="text-[0.62rem] font-semibold text-ink-500 dark:text-ink-400">{bi(l, "points earned", "امتیاز کسب‌شده")}</p>
                </div>
                <div className="rounded-2xl bg-ink-950/[0.03] p-3 dark:bg-white/[0.04]">
                  <p className="font-display text-xl font-extrabold text-ink-950 dark:text-white">{data.sellerStats.rating > 0 ? data.sellerStats.rating.toFixed(1) : "—"}</p>
                  <p className="text-[0.62rem] font-semibold text-ink-500 dark:text-ink-400">{bi(l, "average rating", "میانگین امتیاز")}</p>
                </div>
                <div className="rounded-2xl bg-ink-950/[0.03] p-3 dark:bg-white/[0.04]">
                  <p className="font-display text-xl font-extrabold text-ink-950 dark:text-white">{formatNumber(data.sellerStats.completedOrders, l)}</p>
                  <p className="text-[0.62rem] font-semibold text-ink-500 dark:text-ink-400">{bi(l, "completed", "تکمیل‌شده")}</p>
                </div>
                <div className="rounded-2xl bg-ink-950/[0.03] p-3 dark:bg-white/[0.04]">
                  <p className="font-display text-xl font-extrabold text-ink-950 dark:text-white">{formatNumber(data.sellerStats.openOrders, l)}</p>
                  <p className="text-[0.62rem] font-semibold text-ink-500 dark:text-ink-400">{bi(l, "open", "باز")}</p>
                </div>
              </div>
              <Link href="/orders?scope=selling" className="mt-4 inline-flex text-xs font-bold text-jade-700 hover:underline dark:text-jade-300">
                {bi(l, "Manage selling orders", "مدیریت سفارش‌های فروش")}
              </Link>
            </Card>
          )}

          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-950 dark:text-white">
              <PenLine className="h-4 w-4 text-sand-600 dark:text-sand-300" aria-hidden="true" />
              {bi(l, "Content drafts", "پیش‌نویس‌های محتوا")}
            </h2>
            {data.drafts.length === 0 ? (
              <p className="mt-3 text-xs leading-6 text-ink-500 dark:text-ink-400">
                {bi(l, "No drafts yet. Generate ideas and save your first caption.", "هنوز پیش‌نویسی نیست. ایده بگیرید و اولین کپشن را ذخیره کنید.")}
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {data.drafts.map((draft) => (
                  <li key={draft.id} className="rounded-2xl bg-ink-950/[0.03] p-3 dark:bg-white/[0.04]">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold text-ink-900 dark:text-white">{draft.title}</p>
                      <StatusBadge status={draft.status} label={statusName(l, draft.status)} />
                    </div>
                    <p className="mt-1 line-clamp-2 text-[0.68rem] leading-5 text-ink-500 dark:text-ink-400">{draft.body}</p>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/studio" className="mt-4 inline-block text-xs font-bold text-jade-700 hover:underline dark:text-jade-300">
              {bi(l, "Open content studio", "ورود به استودیو محتوا")}
            </Link>
          </Card>

          <div className="grid gap-3">
            <Link href="/points" className="flex items-center justify-between rounded-3xl border border-ink-950/[0.06] bg-white/85 p-4 text-sm font-bold text-ink-800 transition hover:border-jade-500/40 dark:border-white/[0.07] dark:bg-ink-900/70 dark:text-ink-100">
              <span className="flex items-center gap-2"><Coins className="h-4 w-4 text-sand-600" aria-hidden="true" />{bi(l, "Points ledger", "دفتر امتیاز")}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/notifications" className="flex items-center justify-between rounded-3xl border border-ink-950/[0.06] bg-white/85 p-4 text-sm font-bold text-ink-800 transition hover:border-jade-500/40 dark:border-white/[0.07] dark:bg-ink-900/70 dark:text-ink-100">
              <span className="flex items-center gap-2"><Bell className="h-4 w-4 text-sky-600" aria-hidden="true" />{bi(l, "Notifications", "اعلان‌ها")}
                {data.unreadNotifications > 0 && <Badge tone="rose">{data.unreadNotifications}</Badge>}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/referrals" className="flex items-center justify-between rounded-3xl border border-ink-950/[0.06] bg-white/85 p-4 text-sm font-bold text-ink-800 transition hover:border-jade-500/40 dark:border-white/[0.07] dark:bg-ink-900/70 dark:text-ink-100">
              <span className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-violet-600" aria-hidden="true" />{bi(l, "Referral rewards", "پاداش دعوت")}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </>
  );
}
