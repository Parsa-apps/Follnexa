import Link from "next/link";
import { CalendarClock, Megaphone, PlusCircle, Search, Users } from "lucide-react";
import type { Locale, ServiceCategory } from "@follnexa/core";
import { getDb } from "@/server/db";
import { getSessionUser } from "@/server/auth";
import { listCampaigns } from "@/server/services/campaigns";
import { getLocale } from "@/i18n/server";
import { bi, categoryName } from "@/lib/i18n";
import { formatDate, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { Badge, Card, EmptyState, StatusBadge, buttonStyles } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Campaigns" };

export default async function CampaignsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  const [locale, user, params] = await Promise.all([getLocale(), getSessionUser(), searchParams]);
  const page = Math.max(1, Number(params.page) || 1);
  const category = params.category && params.category !== "all" ? (params.category as ServiceCategory) : undefined;
  const result = listCampaigns(getDb(), { page, pageSize: 9, q: params.q?.trim() || undefined, category }, user?.id);

  return (
    <>
      <PageHeader
        locale={locale as Locale}
        kicker={bi(locale as Locale, "Brand collaborations", "همکاری برندها")}
        title={bi(locale as Locale, "Campaigns with real budgets", "کمپین‌هایی با بودجه واقعی")}
        description={bi(
          locale as Locale,
          "Brands lock points in escrow. Creators apply with a proposal. Progress and payments stay auditable.",
          "برندها امتیاز را در امانت قرار می‌دهند. کریتورها با پیشنهاد درخواست می‌دهند. پیشرفت و پرداخت قابل حسابرسی است.",
        )}
        actions={
          user ? (
            <Link href="/campaigns/new" className={buttonStyles({ size: "sm" })}>
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              {bi(locale as Locale, "Launch a campaign", "ایجاد کمپین")}
            </Link>
          ) : (
            <Link href="/register" className={buttonStyles({ size: "sm" })}>{bi(locale as Locale, "Join to apply", "عضویت برای شرکت")}</Link>
          )
        }
      />

      <form method="get" className="mb-7 flex flex-col gap-2 rounded-3xl border border-ink-950/[0.06] bg-white/70 p-3 sm:flex-row dark:border-white/[0.07] dark:bg-ink-900/60">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
          <input
            name="q"
            defaultValue={params.q ?? ""}
            placeholder={bi(locale as Locale, "Search campaigns…", "جستجوی کمپین…")}
            aria-label={bi(locale as Locale, "Search campaigns", "جستجوی کمپین‌ها")}
            className="h-11 w-full rounded-2xl border border-ink-200 bg-white/80 ps-9 pe-4 text-sm outline-none focus:border-jade-500 focus:ring-4 focus:ring-jade-500/10 dark:border-white/10 dark:bg-ink-950/50 dark:text-white"
          />
        </div>
        <select name="category" defaultValue={params.category ?? "all"} aria-label={bi(locale as Locale, "Category", "دسته‌بندی")} className="h-11 rounded-2xl border border-ink-200 bg-white/80 px-4 text-sm dark:border-white/10 dark:bg-ink-950/50 dark:text-white">
          <option value="all">{bi(locale as Locale, "All categories", "همه دسته‌ها")}</option>
          {["content-strategy", "design", "video", "copywriting", "campaign", "analytics", "consulting", "partnership"].map((value) => (
            <option key={value} value={value}>{categoryName(locale as Locale, value)}</option>
          ))}
        </select>
        <button type="submit" className={buttonStyles({ size: "md" })}>{bi(locale as Locale, "Filter", "اعمال")}</button>
      </form>

      {result.items.length === 0 ? (
        <EmptyState
          title={bi(locale as Locale, "No open campaigns", "کمپین بازی وجود ندارد")}
          description={bi(locale as Locale, "New brand collaborations appear here. You can launch the first one.", "همکاری‌های جدید اینجا نمایش داده می‌شوند. می‌توانید اولین کمپین را بسازید.")}
          icon={<Megaphone className="h-6 w-6" aria-hidden="true" />}
          action={<Link href={user ? "/campaigns/new" : "/register"} className={buttonStyles({ size: "sm" })}>{bi(locale as Locale, "Launch a campaign", "ایجاد کمپین")}</Link>}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {result.items.map((campaign) => (
            <Card key={campaign.id} as="article" interactive className="flex h-full flex-col p-5">
              <div className="flex items-center justify-between gap-2">
                <Badge tone="jade">{categoryName(locale as Locale, campaign.category)}</Badge>
                <StatusBadge status={campaign.status} />
              </div>
              <Link href={`/campaigns/${campaign.id}`} className="focus-ring mt-3 block">
                <h2 className="line-clamp-2 font-display text-lg font-extrabold text-ink-950 hover:text-jade-700 dark:text-white dark:hover:text-jade-300">{campaign.title}</h2>
                <p className="mt-2 line-clamp-3 text-xs leading-6 text-ink-500 dark:text-ink-400">{campaign.description}</p>
              </Link>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-[0.68rem] text-ink-500 dark:text-ink-400">
                <span className="rounded-full bg-sand-100 px-2.5 py-1 font-bold text-sand-800 dark:bg-sand-400/10 dark:text-sand-200">
                  {formatNumber(campaign.budgetPoints, locale as Locale)} {bi(locale as Locale, "points", "امتیاز")}
                </span>
                {campaign.deadline && (
                  <span className="inline-flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" aria-hidden="true" /> {formatDate(campaign.deadline, locale as Locale)}</span>
                )}
                <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" aria-hidden="true" /> {campaign.applicationsCount ?? 0}</span>
              </div>
              <div className="mt-auto flex items-center justify-between border-t border-ink-950/[0.06] pt-4 text-xs dark:border-white/[0.08]">
                <span className="font-semibold text-ink-600 dark:text-ink-300">{campaign.brandName}</span>
                {campaign.hasApplied && <Badge tone="blue">{bi(locale as Locale, "Applied", "درخواست داده‌اید")}</Badge>}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Pagination
        page={result.page}
        pages={result.pages}
        locale={locale as Locale}
        makeHref={(nextPage) => {
          const query = new URLSearchParams();
          if (params.q) query.set("q", params.q);
          if (params.category) query.set("category", params.category);
          if (nextPage > 1) query.set("page", String(nextPage));
          return `/campaigns${query.toString() ? `?${query.toString()}` : ""}`;
        }}
      />
    </>
  );
}
