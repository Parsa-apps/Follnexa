import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Coins, Gift, ShieldCheck, TrendingUp, Wallet } from "lucide-react";
import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { requirePageUser } from "@/lib/page-auth";
import { pointHistory } from "@/server/services/account";
import { getLocale } from "@/i18n/server";
import { bi } from "@/lib/i18n";
import { formatDateTime, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { Badge, Card, EmptyState, StatCard } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Points" };

const TYPE_LABELS: Record<string, { en: string; fa: string }> = {
  signup_bonus: { en: "Signup bonus", fa: "پاداش عضویت" },
  referral_reward: { en: "Referral reward", fa: "پاداش دعوت" },
  order_spend: { en: "Order payment", fa: "پرداخت سفارش" },
  order_earning: { en: "Order earnings", fa: "درآمد سفارش" },
  refund: { en: "Refund", fa: "بازپرداخت" },
  campaign_escrow: { en: "Campaign escrow", fa: "امانت کمپین" },
  campaign_reward: { en: "Campaign reward", fa: "پاداش کمپین" },
  campaign_refund: { en: "Campaign refund", fa: "بازپرداخت کمپین" },
  admin_adjustment: { en: "Admin adjustment", fa: "اصلاح مدیر" },
  dispute_refund: { en: "Dispute refund", fa: "بازپرداخت اختلاف" },
};

export default async function PointsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const [locale, user, params] = await Promise.all([getLocale(), requirePageUser("/points"), searchParams]);
  const l = locale as Locale;
  const page = Math.max(1, Number(params.page) || 1);
  const history = pointHistory(getDb(), user.id, page, 25);

  return (
    <>
      <PageHeader
        locale={l}
        kicker={bi(l, "Points economy", "اقتصاد امتیاز")}
        title={bi(l, "Every point is auditable", "هر امتیاز قابل حسابرسی است")}
        description={bi(
          l,
          "Points are credited and debited only by server-side rules. Users can never change their own balance.",
          "امتیازها فقط با قواعد سمت سرور اضافه یا کسر می‌شوند. کاربر هرگز نمی‌تواند موجودی خود را تغییر دهد.",
        )}
        actions={<Badge tone="jade"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> {bi(l, "Server-validated ledger", "دفتر تأییدشده سمت سرور")}</Badge>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={bi(l, "Current balance", "موجودی فعلی")} value={formatNumber(history.balance, l)} icon={<Wallet className="h-5 w-5" aria-hidden="true" />} tone="jade" />
        <StatCard label={bi(l, "Total earned", "کل کسب‌شده")} value={formatNumber(history.earned, l)} icon={<TrendingUp className="h-5 w-5" aria-hidden="true" />} tone="blue" />
        <StatCard label={bi(l, "Total spent", "کل خرج‌شده")} value={formatNumber(history.spent, l)} icon={<Coins className="h-5 w-5" aria-hidden="true" />} tone="sand" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-ink-950/[0.06] px-6 py-4 dark:border-white/[0.08]">
            <h2 className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{bi(l, "Transaction ledger", "دفتر تراکنش‌ها")}</h2>
            <span className="text-xs text-ink-400">{formatNumber(history.total, l)} {bi(l, "entries", "رکورد")}</span>
          </div>
          {history.items.length === 0 ? (
            <div className="p-6">
              <EmptyState icon={<Coins className="h-5 w-5" aria-hidden="true" />} title={bi(l, "No transactions yet", "هنوز تراکنشی نیست")} description={bi(l, "Complete your profile, refer a friend or deliver an order to earn points.", "پروفایل را کامل کنید، دوست دعوت کنید یا سفارش تحویل دهید تا امتیاز بگیرید.")} />
            </div>
          ) : (
            <>
              <ul className="divide-y divide-ink-950/[0.06] dark:divide-white/[0.08]">
                {history.items.map((item) => {
                  const positive = item.amount >= 0;
                  const label = TYPE_LABELS[item.type];
                  return (
                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${positive ? "bg-jade-100 text-jade-700 dark:bg-jade-500/10 dark:text-jade-300" : "bg-sand-100 text-sand-700 dark:bg-sand-500/10 dark:text-sand-300"}`}>
                          {positive ? <ArrowDownLeft className="h-4 w-4" aria-hidden="true" /> : <ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink-900 dark:text-white">{label ? bi(l, label.en, label.fa) : item.type}</p>
                          <p className="truncate text-[0.68rem] text-ink-500 dark:text-ink-400">{item.description}</p>
                        </div>
                      </div>
                      <div className="text-end">
                        <p className={`text-sm font-extrabold ${positive ? "text-jade-700 dark:text-jade-300" : "text-rose-600 dark:text-rose-300"}`}>
                          {positive ? "+" : ""}{formatNumber(item.amount, l)}
                        </p>
                        <p className="text-[0.6rem] text-ink-400">{formatDateTime(item.createdAt, l)} · {bi(l, "balance", "موجودی")} {formatNumber(item.balanceAfter, l)}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="px-6 pb-4">
                <Pagination page={history.page} pages={history.pages} locale={l} makeHref={(next) => (next === 1 ? "/points" : `/points?page=${next}`)} />
              </div>
            </>
          )}
        </Card>

        <aside className="space-y-5">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-950 dark:text-white">
              <Gift className="h-4 w-4 text-violet-600 dark:text-violet-300" aria-hidden="true" />
              {bi(l, "How to earn", "چگونه امتیاز بگیریم")}
            </h2>
            <ul className="mt-3 space-y-2 text-xs leading-6 text-ink-600 dark:text-ink-300">
              <li>• {bi(l, "Verified referral referrals are rewarded after your friend verifies their email.", "دعوت‌های تأییدشده پس از تأیید ایمیل دوست شما پاداش می‌گیرند.")}</li>
              <li>• {bi(l, "Delivering an accepted order credits seller earnings minus the platform fee.", "تحویل سفارش پذیرفته‌شده، درآمد فروشنده منهای کارمزد را واریز می‌کند.")}</li>
              <li>• {bi(l, "Brand campaigns can reward accepted creators when completed.", "کمپین‌های برند می‌توانند در پایان به کریتورهای پذیرفته‌شده پاداش دهند.")}</li>
            </ul>
            <Link href="/referrals" className="mt-4 inline-block text-xs font-bold text-jade-700 hover:underline dark:text-jade-300">
              {bi(l, "Open referral center", "ورود به مرکز دعوت")}
            </Link>
          </Card>
          <Card className="p-5">
            <h2 className="font-display text-base font-extrabold text-ink-950 dark:text-white">{bi(l, "Fraud protection", "محافظت از تقلب")}</h2>
            <p className="mt-2 text-xs leading-6 text-ink-500 dark:text-ink-400">
              {bi(
                l,
                "Idempotency keys prevent double charges, and every adjustment is written to the audit log. Admin adjustments require a reason.",
                "کلیدهای یکتاسازی از شارژ دوباره جلوگیری می‌کنند و هر اصلاح در گزارش حسابرسی ثبت می‌شود. اصلاح مدیر نیازمند دلیل است.",
              )}
            </p>
          </Card>
        </aside>
      </div>
    </>
  );
}
