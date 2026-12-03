import Link from "next/link";
import { Coins, PlusCircle, ShieldCheck, Store } from "lucide-react";
import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { requirePageUser } from "@/lib/page-auth";
import { getLocale } from "@/i18n/server";
import { bi, categoryName, statusName } from "@/lib/i18n";
import { formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { ServiceForm } from "@/components/forms/market-forms";
import { Badge, Card, EmptyState, StatusBadge, buttonStyles } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Offer a service" };

export default async function SellPage() {
  const user = await requirePageUser("/sell");
  const locale = (await getLocale()) as Locale;
  const rows = getDb()
    .prepare(
      `SELECT s.id, s.title, s.title_fa, s.category, s.price_points, s.status, s.created_at,
              (SELECT COUNT(*) FROM orders o WHERE o.service_id = s.id) AS orders_count
       FROM services s WHERE s.seller_id = ? ORDER BY s.created_at DESC`,
    )
    .all(user.id) as {
    id: string;
    title: string;
    title_fa: string;
    category: string;
    price_points: number;
    status: string;
    created_at: string;
    orders_count: number;
  }[];

  return (
    <>
      <PageHeader
        locale={locale}
        kicker={bi(locale, "Creator economy", "اقتصاد کریتور")}
        title={bi(locale, "Turn your expertise into a service", "تخصص خود را به خدمت تبدیل کنید")}
        description={bi(
          locale,
          "Publish a fixed-scope, fixed-price service. Follnexa holds the buyer's points in escrow and releases your earnings after approval.",
          "یک خدمت با دامنه و قیمت مشخص منتشر کنید. فالنکسا امتیاز خریدار را در امانت نگه می‌دارد و پس از تأیید، درآمد شما را آزاد می‌کند.",
        )}
      />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card className="p-6">
          <h2 className="mb-5 flex items-center gap-2 font-display text-lg font-extrabold text-ink-950 dark:text-white">
            <PlusCircle className="h-5 w-5 text-jade-600 dark:text-jade-300" aria-hidden="true" />
            {bi(locale, "New service", "خدمت جدید")}
          </h2>
          <ServiceForm locale={locale} />
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="font-display text-base font-extrabold text-ink-950 dark:text-white">{bi(locale, "Your services", "خدمات شما")}</h2>
            {rows.length === 0 ? (
              <EmptyState
                title={bi(locale, "No services yet", "هنوز خدمتی ندارید")}
                description={bi(locale, "Your first published service also creates your creator profile.", "اولین خدمت منتشرشده، پروفایل کریتور شما را هم می‌سازد.")}
                icon={<Store className="h-5 w-5" aria-hidden="true" />}
                action={<Link href="/settings" className={buttonStyles({ variant: "secondary", size: "sm" })}>{bi(locale, "Complete your profile", "تکمیل پروفایل")}</Link>}
              />
            ) : (
              <ul className="mt-4 divide-y divide-ink-950/[0.06] dark:divide-white/[0.07]">
                {rows.map((service) => (
                  <li key={service.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <Link href={`/marketplace/${service.id}`} className="truncate text-sm font-bold text-ink-900 hover:text-jade-700 dark:text-white dark:hover:text-jade-300">
                        {locale === "fa" ? service.title_fa : service.title}
                      </Link>
                      <p className="mt-0.5 text-[0.65rem] text-ink-400">
                        {categoryName(locale, service.category)} · {formatNumber(service.price_points, locale)} {bi(locale, "points", "امتیاز")} · {formatNumber(service.orders_count, locale)} {bi(locale, "orders", "سفارش")}
                      </p>
                    </div>
                    <StatusBadge status={service.status} label={statusName(locale, service.status)} />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <h3 className="flex items-center gap-2 font-display text-sm font-extrabold text-ink-950 dark:text-white">
              <ShieldCheck className="h-4 w-4 text-jade-600 dark:text-jade-300" aria-hidden="true" />
              {bi(locale, "How payouts work", "پرداخت‌ها چگونه انجام می‌شود")}
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-6 text-ink-500 dark:text-ink-400">
              <li>{bi(locale, "Buyer points are held in escrow when the order is placed.", "امتیاز خریدار هنگام ثبت سفارش در امانت نگه داشته می‌شود.")}</li>
              <li>{bi(locale, "Follnexa keeps a 10% platform fee; 90% is your earning.", "فالنکسا ۱۰٪ کارمزد می‌گیرد؛ ۹۰٪ درآمد شماست.")}</li>
              <li>{bi(locale, "Earnings release after the buyer approves delivery.", "درآمد پس از تأیید تحویل توسط خریدار آزاد می‌شود.")}</li>
              <li>{bi(locale, "Disputes are reviewed by an administrator with an audit trail.", "اختلاف‌ها توسط مدیر و با ثبت کامل بررسی می‌شوند.")}</li>
            </ul>
            <div className="mt-4 flex items-center gap-2 rounded-2xl bg-sand-100/70 p-3 text-xs font-semibold text-sand-800 dark:bg-sand-400/10 dark:text-sand-200">
              <Coins className="h-4 w-4" aria-hidden="true" />
              {bi(locale, "Never offer fake followers, likes or bot engagement.", "هرگز فالوور جعلی، لایک یا تعامل رباتیک ارائه نکنید.")}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
