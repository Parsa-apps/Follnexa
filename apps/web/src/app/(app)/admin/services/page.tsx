import { ShieldCheck } from "lucide-react";
import type { Locale, ServiceCategory, ServiceStatus } from "@follnexa/core";
import { getDb } from "@/server/db";
import { requirePageAdmin } from "@/lib/page-auth";
import { adminServices, moderateService } from "@/server/services/admin";
import { getLocale } from "@/i18n/server";
import { bi, categoryName, statusName } from "@/lib/i18n";
import { formatDate, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Card, EmptyState, Field, Select, StatusBadge, Textarea, buttonStyles } from "@/components/ui";
import { moderateService as moderateServiceAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Administration" };

type Search = { status?: string; page?: string };

const STATUSES = ["draft", "active", "paused", "removed"] as const;

export default async function AdminServicesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [locale, user, params] = await Promise.all([getLocale(), requirePageAdmin("/admin/services"), searchParams]);
  const l = locale as Locale;
  const status = (STATUSES as readonly string[]).includes(params.status ?? "") ? (params.status as ServiceStatus) : undefined;
  const page = Math.max(1, Number(params.page) || 1);
  const result = adminServices(getDb(), { status, page, pageSize: 12 });
  const categories: ServiceCategory[] = ["content-strategy", "design", "video", "copywriting", "campaign", "analytics", "consulting", "partnership"];

  return (
    <>
      <PageHeader
        locale={l}
        kicker={bi(l, "Marketplace", "بازار")}
        title={bi(l, "Service moderation", "مدیریت خدمات")}
        description={bi(
          l,
          "Review published services, adjust visibility and protect buyers from fraudulent listings.",
          "بررسی خدمات منتشرشده، تنظیم دسترسی و محافظت از خریداران در برابر لیست‌های نادرست.",
        )}
        actions={<Badge tone="sand">{result.total} {bi(l, "services", "خدمات")}</Badge>}
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {(["all", ...STATUSES] as const).map((option) => (
          <a
            key={option}
            href={option === "all" ? "/admin/services" : `/admin/services?status=${option}`}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              (option === "all" && !status) || option === status
                ? "bg-ink-950 text-white dark:bg-white dark:text-ink-950"
                : "border border-ink-200 text-ink-600 hover:bg-ink-950/5 dark:border-white/10 dark:text-ink-300 dark:hover:bg-white/10"
            }`}
          >
            {option === "all" ? bi(l, "All", "همه") : statusName(l, option)}
          </a>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-start text-sm">
            <thead className="bg-ink-950/[0.03] text-xs uppercase tracking-wide text-ink-500 dark:bg-white/[0.03] dark:text-ink-400">
              <tr>
                <th className="px-5 py-3 font-bold">{bi(l, "Service", "خدمت")}</th>
                <th className="px-5 py-3 font-bold">{bi(l, "Category", "دسته‌بندی")}</th>
                <th className="px-5 py-3 font-bold">{bi(l, "Seller", "فروشنده")}</th>
                <th className="px-5 py-3 font-bold">{bi(l, "Status", "وضعیت")}</th>
                <th className="px-5 py-3 font-bold">{bi(l, "Created", "ایجاد")}</th>
                <th className="px-5 py-3 font-bold text-end">{bi(l, "Actions", "اقدامات")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-950/[0.05] dark:divide-white/[0.06]">
              {result.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-ink-500 dark:text-ink-400">
                    <EmptyState icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />} title={bi(l, "No services found", "خدمتی یافت نشد")} />
                  </td>
                </tr>
              ) : (
                result.items.map((service) => (
                  <tr key={service.id} className="text-ink-800 dark:text-ink-200">
                    <td className="max-w-[240px] px-5 py-3 font-bold text-ink-900 dark:text-white">{service.title}</td>
                    <td className="px-5 py-3 font-semibold">{categoryName(l, service.category)}</td>
                    <td className="px-5 py-3 text-[0.78rem] text-ink-500 dark:text-ink-400">{service.sellerName}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={service.status} label={statusName(l, service.status)} />
                    </td>
                    <td className="px-5 py-3 text-[0.78rem] text-ink-500 dark:text-ink-400">{formatDate(service.createdAt, l)}</td>
                    <td className="px-5 py-3 text-end">
                      <form action={moderateServiceAction}>
                        <input type="hidden" name="serviceId" value={service.id} />
                        <input type="hidden" name="status" value={service.status === "active" ? "paused" : "active"} />
                        <Button variant={service.status === "active" ? "secondary" : "primary"} size="sm" type="submit">
                          {service.status === "active" ? bi(l, "Pause", "متوقف") : bi(l, "Activate", "فعال")}
                        </Button>
                      </form>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-ink-950/[0.06] px-5 py-4 dark:border-white/[0.08]">
          <p className="text-xs text-ink-500 dark:text-ink-400">
            {bi(l, "Page", "صفحه")} {result.page} {bi(l, "of", "از")} {result.pages}
          </p>
          <div className="flex gap-2">
            {Array.from({ length: Math.min(5, result.pages) }, (_, index) => {
              const pageNumber = index + 1;
              const active = pageNumber === result.page;
              const href = pageNumber === 1 ? "/admin/services" : `/admin/services?status=${status ?? "all"}&page=${pageNumber}`;
              return (
                <a key={pageNumber} href={href} className={buttonStyles({ variant: active ? "primary" : "secondary", size: "sm" })}>
                  {pageNumber}
                </a>
              );
            })}
          </div>
        </div>
      </Card>
    </>
  );
}
