import Link from "next/link";
import { BadgeCheck, Gift, Link2, ShieldCheck, UserPlus, Users } from "lucide-react";
import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { appUrl } from "@/server/auth";
import { requirePageUser } from "@/lib/page-auth";
import { referralDashboard } from "@/server/services/account";
import { getLocale } from "@/i18n/server";
import { bi, statusName } from "@/lib/i18n";
import { formatDate, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { CopyButton } from "@/components/action-button";
import { Badge, Card, EmptyState, StatCard, StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Referrals" };

export default async function ReferralsPage() {
  const [locale, user] = await Promise.all([getLocale(), requirePageUser("/referrals")]);
  const l = locale as Locale;
  const data = referralDashboard(getDb(), user.id);
  const inviteLink = `${appUrl()}/register?ref=${encodeURIComponent(data.code)}`;

  return (
    <>
      <PageHeader
        locale={l}
        kicker={bi(l, "Referral center", "مرکز دعوت")}
        title={bi(l, "Grow together", "با هم رشد کنیم")}
        description={bi(
          l,
          "Invite real people. Rewards are released only after the invited account verifies its email, preventing fake signup abuse.",
          "افراد واقعی را دعوت کنید. پاداش فقط پس از تأیید ایمیل حساب دعوت‌شده آزاد می‌شود تا از ثبت‌نام ساختگی جلوگیری شود.",
        )}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={bi(l, "Total invited", "کل دعوت‌شده")} value={formatNumber(data.totalInvited, l)} icon={<Users className="h-5 w-5" aria-hidden="true" />} tone="blue" />
        <StatCard label={bi(l, "Points earned", "امتیاز کسب‌شده")} value={formatNumber(data.pointsEarned, l)} icon={<Gift className="h-5 w-5" aria-hidden="true" />} tone="jade" />
        <StatCard label={bi(l, "Pending verification", "در انتظار تأیید")} value={formatNumber(data.pending, l)} icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />} tone="sand" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card className="p-6">
          <h2 className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{bi(l, "Your invite link", "لینک دعوت شما")}</h2>
          <p className="mt-1 text-xs text-ink-500 dark:text-ink-400">{bi(l, "Share it with creators and clients who will genuinely use Follnexa.", "آن را با کریتورها و مشتریانی به اشتراک بگذارید که واقعاً از فالنکسا استفاده می‌کنند.")}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-ink-200 bg-white/70 p-2 dark:border-white/10 dark:bg-ink-950/40">
            <Link2 className="ms-2 h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />
            <code className="min-w-0 flex-1 truncate px-1 text-xs text-ink-700 dark:text-ink-200">{inviteLink}</code>
            <CopyButton value={inviteLink} label={bi(l, "Copy link", "کپی لینک")} copiedLabel={bi(l, "Copied", "کپی شد")} />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            <Badge tone="violet">{bi(l, "Code", "کد")}: {data.code}</Badge>
            <Badge tone={data.emailVerified ? "jade" : "sand"}>
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {data.emailVerified ? bi(l, "Your email is verified", "ایمیل شما تأیید شده") : bi(l, "Verify your email to earn", "برای کسب امتیاز ایمیل را تأیید کنید")}
            </Badge>
          </div>
          {!data.emailVerified && (
            <p className="mt-4 rounded-2xl bg-sand-50 p-3 text-xs leading-6 text-sand-900 dark:bg-sand-400/10 dark:text-sand-100">
              {bi(l, "Referral rewards require a verified email on both accounts.", "پاداش دعوت نیازمند ایمیل تأییدشده در هر دو حساب است.")}
              {" "}
              <Link href="/verify-email" className="font-bold underline">{bi(l, "Verify now", "همین حالا تأیید کنید")}</Link>
            </p>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-950 dark:text-white">
            <UserPlus className="h-4 w-4 text-jade-600 dark:text-jade-300" aria-hidden="true" />
            {bi(l, "How it works", "چگونه کار می‌کند")}
          </h2>
          <ol className="mt-3 space-y-3 text-xs leading-6 text-ink-600 dark:text-ink-300">
            <li><span className="font-bold">1.</span> {bi(l, "Share your unique link.", "لینک یکتای خود را به اشتراک بگذارید.")}</li>
            <li><span className="font-bold">2.</span> {bi(l, "Your friend creates an account and verifies their email.", "دوست شما حساب می‌سازد و ایمیلش را تأیید می‌کند.")}</li>
            <li><span className="font-bold">3.</span> {bi(l, "The referral is checked for duplicate IPs and abuse signals.", "دعوت از نظر IP تکراری و نشانه‌های سوءاستفاده بررسی می‌شود.")}</li>
            <li><span className="font-bold">4.</span> {bi(l, "Both accounts receive points once the referral is approved.", "پس از تأیید دعوت، هر دو حساب امتیاز می‌گیرند.")}</li>
          </ol>
          <p className="mt-4 rounded-2xl bg-ink-950/[0.03] p-3 text-[0.68rem] leading-5 text-ink-500 dark:bg-white/[0.04] dark:text-ink-400">
            {bi(l, "Self-referrals, disposable emails and duplicate devices are flagged for manual review.", "دعوت از خود، ایمیل موقت و دستگاه تکراری برای بررسی دستی علامت‌گذاری می‌شوند.")}
          </p>
        </Card>
      </div>

      <section className="mt-8">
        <h2 className="mb-4 font-display text-lg font-extrabold text-ink-950 dark:text-white">{bi(l, "Referral history", "تاریخچه دعوت‌ها")}</h2>
        {data.items.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" aria-hidden="true" />}
            title={bi(l, "No referrals yet", "هنوز دعوتی ثبت نشده")}
            description={bi(l, "Share your link to start building your network.", "برای شروع شبکه‌سازی لینک خود را به اشتراک بگذارید.")}
          />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {data.items.map((item) => (
              <li key={item.id}>
                <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink-900 dark:text-white">{item.referredName}</p>
                    <p className="text-[0.65rem] text-ink-400">{formatDate(item.createdAt, l)}{item.flaggedReason ? ` · ${item.flaggedReason}` : ""}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={item.status} label={statusName(l, item.status)} />
                    {item.status === "rewarded" && (
                      <span className="text-xs font-extrabold text-jade-700 dark:text-jade-300">+{formatNumber(item.rewardReferrer, l)}</span>
                    )}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
