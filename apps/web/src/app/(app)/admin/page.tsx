import Link from "next/link";
import { ArrowRight, ClipboardList, Coins, Megaphone, ShieldCheck, Store, TrendingUp, Users } from "lucide-react";
import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { requirePageAdmin } from "@/lib/page-auth";
import { adminCampaigns, adminDisputes, adminReferrals, adminStats, chartData } from "@/server/services/admin";
import { getLocale } from "@/i18n/server";
import { bi, statusName } from "@/lib/i18n";
import { formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Avatar, Badge, Card, EmptyState, SectionHeading, StatCard, StatusBadge, buttonStyles } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Administration" };

export default async function AdminPage() {
  const [locale, user] = await Promise.all([getLocale(), requirePageAdmin("/admin")]);
  const l = locale as Locale;
  const stats = adminStats(getDb());
  const chart = chartData(getDb());
  const disputes = adminDisputes(getDb());
  const referrals = adminReferrals(getDb());
  const campaigns = adminCampaigns(getDb());

  const pendingDisputes = disputes.filter((dispute) => dispute.status === "open");
  const pendingReferrals = referrals.filter((referral) => referral.status === "pending" || referral.status === "flagged");
  const openCampaigns = campaigns.filter((campaign) => campaign.status === "open" || campaign.status === "in_progress");

  return (
    <>
      <PageHeader
        locale={l}
        kicker={bi(l, "Operations", "عملیات")}
        title={bi(l, "Administration", "مدیریت پلتفرم")}
        description={bi(
          l,
          "Operational control with a full audit trail. Every administrative action is recorded in the audit log and mirrored to security events.",
          "کنترل عملیاتی کامل با ردیابی وثیقه‌ای. هر اقدام مدیریتی در فایل ردیابی ثبت و در رویدادهای امنیتی همگام می‌شود.",
        )}
        actions={
          <>
            <Badge tone="sand"><TrendingUp className="h-3.5 w-3.5" aria-hidden="true" /> {formatNumber(stats.signupsLast7Days, l)} {bi(l, "signups / 7 days", "ثبت‌نام در ۷ روز")}</Badge>
            <Badge tone="rose"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> {stats.openDisputes} {bi(l, "open disputes", "اختلافات باز")}</Badge>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={bi(l, "Total users", "کاربران")}
          value={formatNumber(stats.users, l)}
          icon={<Users className="h-5 w-5" aria-hidden="true" />}
          hint={`${formatNumber(stats.activeUsers, l)} ${bi(l, "active", "فعال")}`}
          tone="jade"
        />
        <StatCard
          label={bi(l, "Points in circulation", "امتیاز در گردش")}
          value={formatNumber(stats.pointsInCirculation, l)}
          icon={<Coins className="h-5 w-5" aria-hidden="true" />}
          hint={`${formatNumber(stats.revenuePoints, l)} ${bi(l, "points revenue", "امتیاز درآمد")}`}
          tone="sand"
        />
        <StatCard
          label={bi(l, "Open orders", "سفارش‌های باز")}
          value={formatNumber(stats.openOrders, l)}
          icon={<ClipboardList className="h-5 w-5" aria-hidden="true" />}
          hint={`${formatNumber(stats.completedOrders, l)} ${bi(l, "completed", "تکمیل‌شده")}`}
          tone="blue"
        />
        <StatCard
          label={bi(l, "Pending referrals", "دعوت‌های در انتظار")}
          value={formatNumber(stats.pendingReferrals, l)}
          icon={<Megaphone className="h-5 w-5" aria-hidden="true" />}
          hint={`${openCampaigns.length} ${bi(l, "open campaigns", "کمپین باز")}`}
          tone="violet"
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <section>
            <SectionHeading
              title={bi(l, "Platform activity", "فعیت پلتفرم")}
              description={bi(l, "Signups, orders and completed revenue over the last 14 days.", "ثبت‌نام، سفارش‌ها و درآمد تکمیل‌شده در ۱۴ روز گذشته.")}
            />
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-start text-sm">
                  <thead className="bg-ink-950/[0.03] text-xs uppercase tracking-wide text-ink-500 dark:bg-white/[0.03] dark:text-ink-400">
                    <tr>
                      <th className="px-5 py-3 font-bold">{bi(l, "Date", "تاریخ")}</th>
                      <th className="px-5 py-3 font-bold">{bi(l, "Signups", "ثبت‌نام")}</th>
                      <th className="px-5 py-3 font-bold">{bi(l, "Orders", "سفارش")}</th>
                      <th className="px-5 py-3 font-bold">{bi(l, "Revenue (points)", "درآمد (امتیاز)")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-950/[0.05] dark:divide-white/[0.06]">
                    {chart.map((row) => (
                      <tr key={row.date} className="text-ink-800 dark:text-ink-200">
                        <td className="px-5 py-3 font-semibold">{row.date}</td>
                        <td className="px-5 py-3">{formatNumber(row.signups, l)}</td>
                        <td className="px-5 py-3">{formatNumber(row.orders, l)}</td>
                        <td className="px-5 py-3 font-bold text-jade-700 dark:text-jade-300">{formatNumber(row.revenue, l)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </section>

          <section>
            <SectionHeading
              title={bi(l, "Open disputes", "اختلافات باز")}
              description={bi(l, "Disputes waiting for an administrative decision.", "اختلافاتی که منتظر تصمیم اداری هستند.")}
              action={
                <Link href="/admin/orders" className="text-xs font-bold text-jade-700 hover:underline dark:text-jade-300">
                  {bi(l, "Open dispute queue", "صف اختلافات")}
                </Link>
              }
            />
            {pendingDisputes.length === 0 ? (
              <EmptyState
                icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
                title={bi(l, "No open disputes", "هیچ اختلافی باز نیست")}
                description={bi(l, "The dispute queue is clear.", "صف اختلافات خالی است.")}
              />
            ) : (
              <div className="space-y-3">
                {pendingDisputes.slice(0, 5).map((dispute) => (
                  <Card key={dispute.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink-900 dark:text-white">{dispute.serviceTitle}</p>
                      <p className="mt-0.5 text-[0.68rem] text-ink-500 dark:text-ink-400">
                        {bi(l, "Order", "سفارش")}: {dispute.orderId.slice(0, 8)} · {bi(l, "Buyer", "خریدار")}: {dispute.buyerName} · {bi(l, "Seller", "فروشنده")}: {dispute.sellerName}
                      </p>
                    </div>
                    <StatusBadge status={dispute.status} label={statusName(l, dispute.status)} />
                  </Card>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-950 dark:text-white">
              <Store className="h-4 w-4 text-jade-600 dark:text-jade-300" aria-hidden="true" />
              {bi(l, "Marketplace health", "سلامت بازار")}
            </h2>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-2xl bg-ink-950/[0.03] p-3 dark:bg-white/[0.04]">
                <span className="text-ink-600 dark:text-ink-300">{bi(l, "Services listed", "خدمات منتشرشده")}</span>
                <span className="font-extrabold text-ink-950 dark:text-white">{formatNumber(stats.services, l)}</span>
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-ink-950/[0.03] p-3 dark:bg-white/[0.04]">
                <span className="text-ink-600 dark:text-ink-300">{bi(l, "Active services", "خدمات فعال")}</span>
                <span className="font-extrabold text-ink-950 dark:text-white">{formatNumber(stats.activeServices, l)}</span>
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-ink-950/[0.03] p-3 dark:bg-white/[0.04]">
                <span className="text-ink-600 dark:text-ink-300">{bi(l, "Creators", "کریتورها")}</span>
                <span className="font-extrabold text-ink-950 dark:text-white">{formatNumber(stats.creators, l)}</span>
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-ink-950/[0.03] p-3 dark:bg-white/[0.04]">
                <span className="text-ink-600 dark:text-ink-300">{bi(l, "GMV (points)", "ارزش معامله (امتیاز)")}</span>
                <span className="font-extrabold text-jade-700 dark:text-jade-300">{formatNumber(stats.gmvPoints, l)}</span>
              </div>
            </div>
            <Link href="/marketplace" className="mt-4 inline-flex text-xs font-bold text-jade-700 hover:underline dark:text-jade-300">
              {bi(l, "Open marketplace", "بازار")}
            </Link>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-950 dark:text-white">
              <Megaphone className="h-4 w-4 text-sand-600 dark:text-sand-300" aria-hidden="true" />
              {bi(l, "Campaign queue", "صف کمپین‌ها")}
            </h2>
            {openCampaigns.length === 0 ? (
              <p className="mt-3 text-xs leading-6 text-ink-500 dark:text-ink-400">{bi(l, "No open campaigns right now.", "در حال حاضر کمپینی باز نیست.")}</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {openCampaigns.slice(0, 5).map((campaign) => (
                  <li key={campaign.id} className="flex items-center justify-between gap-2 rounded-2xl bg-ink-950/[0.03] p-3 dark:bg-white/[0.04]">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink-900 dark:text-white">{campaign.title}</p>
                      <p className="text-[0.68rem] text-ink-500 dark:text-ink-400">{campaign.brandName}</p>
                    </div>
                    <Badge tone="sand">{formatNumber(campaign.budgetPoints, l)} pts</Badge>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/admin/campaigns" className="mt-4 inline-block text-xs font-bold text-jade-700 hover:underline dark:text-jade-300">
              {bi(l, "Manage campaigns", "مدیریت کمپین‌ها")}
            </Link>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Avatar name={user.name} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink-900 dark:text-white">{user.name}</p>
                <p className="truncate text-[0.68rem] text-ink-400">{user.email}</p>
              </div>
            </div>
            <div className="mt-4">
              <Link href="/settings" className={buttonStyles({ variant: "secondary", size: "sm" })}>
                {bi(l, "Account settings", "تنظیمات حساب")}
              </Link>
            </div>
          </Card>
        </aside>
      </div>
    </>
  );
}
