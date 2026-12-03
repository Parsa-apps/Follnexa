import Link from "next/link";
import { Filter, PlusCircle, Search, Store } from "lucide-react";
import type { Locale, ServiceCategory } from "@follnexa/core";
import { getDb } from "@/server/db";
import { getSessionUser } from "@/server/auth";
import { listServices, categoryCounts } from "@/server/services/marketplace";
import { getLocale } from "@/i18n/server";
import { bi, categoryName } from "@/lib/i18n";
import { formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { ServiceCard } from "@/components/service-card";
import { Button, Card, EmptyState, Select, buttonStyles } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Marketplace" };

type Search = { q?: string; category?: string; sort?: string; page?: string };

export default async function MarketplacePage({ searchParams }: { searchParams: Promise<Search> }) {
  const [locale, user, params] = await Promise.all([getLocale(), getSessionUser(), searchParams]);
  const db = getDb();
  const page = Math.max(1, Number(params.page) || 1);
  const sort = ["newest", "price-asc", "price-desc", "rating"].includes(params.sort ?? "")
    ? (params.sort as "newest" | "price-asc" | "price-desc" | "rating")
    : "newest";
  const category = params.category && params.category !== "all" ? (params.category as ServiceCategory) : undefined;
  const result = listServices(db, { page, pageSize: 12, q: params.q?.trim() || undefined, category, sort });
  const categories = categoryCounts(db);
  const total = categories.reduce((sum, item) => sum + item.count, 0);

  const hrefFor = (nextPage: number) => {
    const query = new URLSearchParams();
    if (params.q) query.set("q", params.q);
    if (params.category) query.set("category", params.category);
    if (sort !== "newest") query.set("sort", sort);
    if (nextPage > 1) query.set("page", String(nextPage));
    return `/marketplace${query.toString() ? `?${query.toString()}` : ""}`;
  };

  return (
    <>
      <PageHeader
        locale={locale as Locale}
        kicker={bi(locale as Locale, "Marketplace", "بازار خدمات")}
        title={bi(locale as Locale, "Hire real specialists", "متخصص واقعی استخدام کنید")}
        description={bi(
          locale as Locale,
          "Strategy, design, video, copy and campaigns with transparent pricing and escrow protection. No fake engagement, ever.",
          "استراتژی، طراحی، ویدیو، متن و کمپین با قیمت شفاف و پرداخت امانی. بدون تعامل ساختگی.",
        )}
        actions={
          user ? (
            <Link href="/sell" className={buttonStyles({ size: "sm" })}>
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              {bi(locale as Locale, "Offer a service", "ارائه خدمت")}
            </Link>
          ) : (
            <Link href="/register" className={buttonStyles({ size: "sm" })}>
              {bi(locale as Locale, "Join Follnexa", "عضویت در فالنکسا")}
            </Link>
          )
        }
      />

      <div className="mb-6 grid gap-3 lg:grid-cols-[1fr_auto]">
        <form method="get" className="flex flex-col gap-2 rounded-3xl border border-ink-950/[0.06] bg-white/70 p-3 sm:flex-row dark:border-white/[0.07] dark:bg-ink-900/60">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
            <input
              name="q"
              defaultValue={params.q ?? ""}
              placeholder={bi(locale as Locale, "Search services, skills, outcomes…", "جستجوی خدمت، مهارت یا نتیجه…")}
              aria-label={bi(locale as Locale, "Search services", "جستجوی خدمات")}
              className="h-11 w-full rounded-2xl border border-ink-200 bg-white/80 ps-9 pe-4 text-sm outline-none focus:border-jade-500 focus:ring-4 focus:ring-jade-500/10 dark:border-white/10 dark:bg-ink-950/50 dark:text-white"
            />
          </div>
          <Select name="category" defaultValue={params.category ?? "all"} aria-label={bi(locale as Locale, "Category", "دسته‌بندی")} className="sm:w-48">
            <option value="all">{bi(locale as Locale, "All categories", "همه دسته‌ها")}</option>
            {categories.map((item) => (
              <option key={item.category} value={item.category}>{categoryName(locale as Locale, item.category)}</option>
            ))}
          </Select>
          <Select name="sort" defaultValue={sort} aria-label={bi(locale as Locale, "Sort", "ترتیب")} className="sm:w-44">
            <option value="newest">{bi(locale as Locale, "Newest", "جدیدترین")}</option>
            <option value="rating">{bi(locale as Locale, "Top rated", "بالاترین امتیاز")}</option>
            <option value="price-asc">{bi(locale as Locale, "Price: low to high", "قیمت: کم به زیاد")}</option>
            <option value="price-desc">{bi(locale as Locale, "Price: high to low", "قیمت: زیاد به کم")}</option>
          </Select>
          <Button type="submit" size="md">
            <Filter className="h-4 w-4" aria-hidden="true" />
            {bi(locale as Locale, "Filter", "اعمال")}
          </Button>
        </form>
        <Card className="flex items-center gap-3 px-4 py-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-jade-100 text-jade-700 dark:bg-jade-500/10 dark:text-jade-300">
            <Store className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-wider text-ink-400">{bi(locale as Locale, "Active services", "خدمات فعال")}</p>
            <p className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{formatNumber(total, locale as Locale)}</p>
          </div>
        </Card>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <Link
          href="/marketplace"
          className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${!category ? "bg-ink-950 text-white dark:bg-white dark:text-ink-950" : "border border-ink-200 text-ink-600 hover:bg-ink-950/5 dark:border-white/10 dark:text-ink-300"}`}
        >
          {bi(locale as Locale, "All", "همه")}
        </Link>
        {categories.map((item) => (
          <Link
            key={item.category}
            href={`/marketplace?category=${item.category}`}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${category === item.category ? "bg-jade-600 text-white" : "border border-ink-200 text-ink-600 hover:bg-ink-950/5 dark:border-white/10 dark:text-ink-300"}`}
          >
            {categoryName(locale as Locale, item.category)}
            <span className="ms-1.5 opacity-60">{formatNumber(item.count, locale as Locale)}</span>
          </Link>
        ))}
      </div>

      {result.items.length === 0 ? (
        <EmptyState
          title={bi(locale as Locale, "No services match this search", "خدمتی با این جستجو پیدا نشد")}
          description={bi(locale as Locale, "Try a broader term or a different category.", "عبارت کلی‌تری یا دسته دیگری را امتحان کنید.")}
          icon={<Store className="h-6 w-6" aria-hidden="true" />}
          action={<Link href="/marketplace" className={buttonStyles({ variant: "secondary", size: "sm" })}>{bi(locale as Locale, "Clear filters", "پاک کردن فیلترها")}</Link>}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {result.items.map((service) => (
            <ServiceCard key={service.id} locale={locale as Locale} service={service} />
          ))}
        </div>
      )}

      <Pagination page={result.page} pages={result.pages} locale={locale as Locale} makeHref={hrefFor} />
    </>
  );
}
