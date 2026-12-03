import { ShieldCheck } from "lucide-react";
import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { requirePageAdmin } from "@/lib/page-auth";
import { securityEvents } from "@/server/services/admin";
import { getLocale } from "@/i18n/server";
import { bi } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Badge, Card, EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Administration" };

type Search = { page?: string };

export default async function AdminSecurityPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [locale, user, params] = await Promise.all([getLocale(), requirePageAdmin("/admin/security"), searchParams]);
  const l = locale as Locale;
  const page = Math.max(1, Number(params.page) || 1);
  const result = securityEvents(getDb(), page, 25);

  return (
    <>
      <PageHeader
        locale={l}
        kicker={bi(l, "Security", "امنیت")}
        title={bi(l, "Security events", "رویدادهای امنیتی")}
        description={bi(
          l,
          "Suspicious sign-ins, privilege changes and admin actions are surfaced here for review.",
          "ورودهای مشکوک، تغییرات اختیارات و اقدامات مدیریتی اینجا برای بررسی نمایش داده می‌شود.",
        )}
        actions={<Badge tone="rose">{result.items.length} {bi(l, "recent", "اخیر")}</Badge>}
      />

      <Card className="overflow-hidden">
        {result.items.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />} title={bi(l, "No security events", "رویداد امنیتی ثبت نشده")} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-start text-sm">
              <thead className="bg-ink-950/[0.03] text-xs uppercase tracking-wide text-ink-500 dark:bg-white/[0.03] dark:text-ink-400">
                <tr>
                  <th className="px-5 py-3 font-bold">{bi(l, "When", "زمان")}</th>
                  <th className="px-5 py-3 font-bold">{bi(l, "Type", "نوع")}</th>
                  <th className="px-5 py-3 font-bold">{bi(l, "User", "کاربر")}</th>
                  <th className="px-5 py-3 font-bold">{bi(l, "Severity", "شدت")}</th>
                  <th className="px-5 py-3 font-bold">{bi(l, "IP", "آدرس IP")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-950/[0.05] dark:divide-white/[0.06]">
                {result.items.map((row) => (
                  <tr key={row.id} className="text-ink-800 dark:text-ink-200">
                    <td className="px-5 py-3 text-[0.78rem] text-ink-500 dark:text-ink-400">{formatDateTime(row.createdAt, l)}</td>
                    <td className="px-5 py-3 font-bold text-ink-900 dark:text-white">{row.type}</td>
                    <td className="px-5 py-3 text-[0.78rem] text-ink-500 dark:text-ink-400">{row.userName ?? "—"}</td>
                    <td className="px-5 py-3">
                      <Badge tone={row.severity === "high" ? "rose" : row.severity === "medium" ? "sand" : "blue"}>{row.severity}</Badge>
                    </td>
                    <td className="px-5 py-3 font-mono text-[0.72rem] text-ink-500 dark:text-ink-400">{row.ip ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
