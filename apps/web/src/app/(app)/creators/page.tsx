import Link from "next/link";
import { BadgeCheck, MapPin, Search, Star, Users } from "lucide-react";
import type { Locale, ServiceCategory } from "@follnexa/core";
import { getDb } from "@/server/db";
import { listCreators } from "@/server/services/creators";
import { getLocale } from "@/i18n/server";
import { bi, categoryName } from "@/lib/i18n";
import { formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { Avatar, Badge, Card, EmptyState, Stars, buttonStyles } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Creators" };

export default async function CreatorsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  const [locale, params] = await Promise.all([getLocale(), searchParams]);
  const page = Math.max(1, Number(params.page) || 1);
  const category = params.category && params.category !== "all" ? (params.category as ServiceCategory) : undefined;
  const result = listCreators(getDb(), { q: params.q?.trim() || undefined, category, page, pageSize: 12 });

  const hrefFor = (nextPage: number) => {
    const query = new URLSearchParams();
    if (params.q) query.set("q", params.q);
    if (params.category) query.set("category", params.category);
    if (nextPage > 1) query.set("page", String(nextPage));
    return `/creators${query.toString() ? `?${query.toString()}` : ""}`;
  };

  return (
    <>
      <PageHeader
        locale={locale as Locale}
        kicker={bi(locale as Locale, "Creator network", "شبکه کریتورها")}
        title={bi(locale as Locale, "Real people, real portfolios", "آدم‌های واقعی، نمونه‌کار واقعی")}
        description={bi(locale as Locale, "Find specialists by skill, audience and verified history. Ratings come only from completed orders.", "متخصص را بر اساس مهارت، مخاطب و سابقه تأییدشده پیدا کنید. امتیازها فقط از سفارش‌های تکمیل‌شده می‌آیند.")}
      />

      <form method="get" className="mb-7 flex flex-col gap-2 rounded-3xl border border-ink-950/[0.06] bg-white/70 p-3 sm:flex-row dark:border-white/[0.07] dark:bg-ink-900/60">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
          <input
            name="q"
            defaultValue={params.q ?? ""}
            placeholder={bi(locale as Locale, "Search creators, headlines, skills…", "جستجوی کریتور، تخصص یا مهارت…")}
            aria-label={bi(locale as Locale, "Search creators", "جستجوی کریتورها")}
            className="h-11 w-full rounded-2xl border border-ink-200 bg-white/80 ps-9 pe-4 text-sm outline-none focus:border-jade-500 focus:ring-4 focus:ring-jade-500/10 dark:border-white/10 dark:bg-ink-950/50 dark:text-white"
          />
        </div>
        <select
          name="category"
          defaultValue={params.category ?? "all"}
          className="h-11 rounded-2xl border border-ink-200 bg-white/80 px-4 text-sm dark:border-white/10 dark:bg-ink-950/50 dark:text-white"
          aria-label={bi(locale as Locale, "Category", "دسته‌بندی")}
        >
          <option value="all">{bi(locale as Locale, "All skills", "همه مهارت‌ها")}</option>
          {["content-strategy", "design", "video", "copywriting", "campaign", "analytics", "consulting", "partnership"].map((value) => (
            <option key={value} value={value}>{categoryName(locale as Locale, value)}</option>
          ))}
        </select>
        <button type="submit" className={buttonStyles({ size: "md" })}>{bi(locale as Locale, "Search", "جستجو")}</button>
      </form>

      {result.items.length === 0 ? (
        <EmptyState
          title={bi(locale as Locale, "No creators found", "کریتوری پیدا نشد")}
          description={bi(locale as Locale, "Try another skill or a broader search.", "مهارت دیگری یا جستجوی کلی‌تری را امتحان کنید.")}
          icon={<Users className="h-6 w-6" aria-hidden="true" />}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {result.items.map((creator) => (
            <Card key={creator.userId} as="article" interactive className="flex h-full flex-col p-5">
              <div className="flex items-start gap-3">
                <Avatar name={creator.name} src={creator.avatarUrl} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 font-display text-base font-extrabold text-ink-950 dark:text-white">
                    <span className="truncate">{creator.name}</span>
                    {creator.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-jade-600 dark:text-jade-400" aria-label={bi(locale as Locale, "Verified", "تأییدشده")} />}
                  </p>
                  <p className="line-clamp-2 text-xs leading-5 text-ink-500 dark:text-ink-400">{creator.headline}</p>
                  {creator.city && (
                    <p className="mt-1 flex items-center gap-1 text-[0.65rem] text-ink-400">
                      <MapPin className="h-3 w-3" aria-hidden="true" /> {creator.city}
                    </p>
                  )}
                </div>
              </div>
              <p className="mt-3 line-clamp-2 text-xs leading-6 text-ink-500 dark:text-ink-400">{creator.bio}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {creator.categories.slice(0, 3).map((value) => (
                  <Badge key={value} tone="jade">{categoryName(locale as Locale, value)}</Badge>
                ))}
              </div>
              <div className="mt-auto flex items-center justify-between border-t border-ink-950/[0.06] pt-4 text-xs dark:border-white/[0.08]">
                <Stars rating={creator.rating} count={creator.completedOrders} label={bi(locale as Locale, "Rating", "امتیاز")} />
                <span className="font-semibold text-ink-500 dark:text-ink-400">
                  {formatNumber(creator.servicesCount, locale as Locale)} {bi(locale as Locale, "services", "خدمت")}
                </span>
              </div>
              <Link href={`/creators/${creator.userId}`} className={buttonStyles({ variant: "secondary", size: "sm", className: "mt-3 w-full" })}>
                {bi(locale as Locale, "View profile", "مشاهده پروفایل")}
              </Link>
            </Card>
          ))}
        </div>
      )}
      <Pagination page={result.page} pages={result.pages} locale={locale as Locale} makeHref={hrefFor} />
    </>
  );
}
