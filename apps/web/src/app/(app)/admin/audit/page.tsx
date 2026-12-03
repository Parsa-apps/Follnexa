import { ShieldCheck } from "lucide-react";
import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { requirePageAdmin } from "@/lib/page-auth";
import { auditLogs, securityEvents } from "@/server/services/admin";
import { getLocale } from "@/i18n/server";
import { bi } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Badge, Card, EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Administration" };

type Search = { page?: string };

export default async function AdminAuditPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [locale, user, params] = await Promise.all([getLocale(), requirePageAdmin("/admin/audit"), searchParams]);
  const l = locale as Locale;
  const page = Math.max(1, Number(params.page) || 1);
  const result = auditLogs(getDb(), page, 25);

  return (
    <>
      <PageHeader
        locale={l}
        kicker={bi(l, "Security", "امنیت")}
        title={bi(l, "Audit log", "سیستم ردیابی")}
        description={bi(
          l,
          "Administrative and security-relevant actions are written here with actor, entity and metadata.",
          "اقدامات مدیریتی و امنیتی با actor، entity و metadata اینجا ثبت می‌شود.",
        )}
        actions={<Badge tone="neutral">{result.total} {bi(l, "entries", "رکورد")}</Badge>}
      />

      <Card className="overflow-hidden">
        {result.items.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />} title={bi(l, "No audit entries yet", "هنوز ردیابی ثبت نشده")} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-start text-sm">
              <thead className="bg-ink-950/[0.03] text-xs uppercase tracking-wide text-ink-500 dark:bg-white/[0.03] dark:text-ink-400">
                <tr>
                  <th className="px-5 py-3 font-bold">{bi(l, "When", "زمان")}</th>
                  <th className="px-5 py-3 font-bold">{bi(l, "Actor", "عامل")}</th>
                  <th className="px-5 py-3 font-bold">{bi(l, "Action", "اقدام")}</th>
                  <th className="px-5 py-3 font-bold">{bi(l, "Entity", "شیء")}</th>
                  <th className="px-5 py-3 font-bold">{bi(l, "IP", "آدرس IP")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-950/[0.05] dark:divide-white/[0.06]">
                {result.items.map((row) => (
                  <tr key={row.id} className="text-ink-800 dark:text-ink-200">
                    <td className="px-5 py-3 text-[0.78rem] text-ink-500 dark:text-ink-400">{formatDateTime(row.createdAt, l)}</td>
                    <td className="px-5 py-3 font-semibold">{row.actorName ?? "—"}</td>
                    <td className="px-5 py-3 font-bold text-ink-900 dark:text-white">{row.action}</td>
                    <td className="px-5 py-3 text-[0.78rem] text-ink-500 dark:text-ink-400">{row.entity ?? "—"} {row.entityId ? `(${row.entityId.slice(0, 8)})` : ""}</td>
                    <td className="px-5 py-3 font-mono text-[0.72rem] text-ink-500 dark:text-ink-400">{row.ip ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between border-t border-ink-950/[0.06] px-5 py-4 dark:border-white/[0.08]">
          <p className="text-xs text-ink-500 dark:text-ink-400">
            {bi(l, "Page", "صفحه")} {result.page} {bi(l, "of", "از")} {result.pages}
          </p>
          <div className="flex gap-2">
            {Array.from({ length: Math.min(5, result.pages) }, (_, index) => {
              const pageNumber = index + 1;
              const active = pageNumber === result.page;
              const href = pageNumber === 1 ? "/admin/audit" : `/admin/audit?page=${pageNumber}`;
              return (
                <a key={pageNumber} href={href} className="rounded-full bg-ink-950 px-3 py-1.5 text-xs font-bold text-white dark:bg-white dark:text-ink-950">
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
