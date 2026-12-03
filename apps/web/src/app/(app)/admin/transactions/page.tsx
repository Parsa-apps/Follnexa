import type { Locale } from "@follnexa/core";
import { Coins } from "lucide-react";
import { getDb } from "@/server/db";
import { requirePageAdmin } from "@/lib/page-auth";
import { adminTransactions } from "@/server/services/admin";
import { getLocale } from "@/i18n/server";
import { bi } from "@/lib/i18n";
import { formatDateTime, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Badge, Card, EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Administration" };

type Search = { page?: string; type?: string };

export default async function AdminTransactionsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [locale, user, params] = await Promise.all([getLocale(), requirePageAdmin("/admin/transactions"), searchParams]);
  const l = locale as Locale;
  const page = Math.max(1, Number(params.page) || 1);
  const result = adminTransactions(getDb(), { page, pageSize: 25 });

  return (
    <>
      <PageHeader
        locale={l}
        kicker={bi(l, "Points economy", "اقتصاد امتیاز")}
        title={bi(l, "Point ledger", "دفتر امتیاز")}
        description={bi(
          l,
          "Immutable point movements across users, orders, referrals and campaigns.",
          "حرکت‌های ثبت‌شده امتیازها در بین کاربران، سفارش‌ها، دعوت‌ها و کمپین‌ها.",
        )}
        actions={<Badge tone="jade">{result.total} {bi(l, "entries", "رکورد")}</Badge>}
      />

      <Card className="overflow-hidden">
        {result.items.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={<Coins className="h-5 w-5" aria-hidden="true" />} title={bi(l, "No ledger entries yet", "هنوز رکوردی ثبت نشده")} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-start text-sm">
              <thead className="bg-ink-950/[0.03] text-xs uppercase tracking-wide text-ink-500 dark:bg-white/[0.03] dark:text-ink-400">
                <tr>
                  <th className="px-5 py-3 font-bold">{bi(l, "User", "کاربر")}</th>
                  <th className="px-5 py-3 font-bold">{bi(l, "Type", "نوع")}</th>
                  <th className="px-5 py-3 font-bold">{bi(l, "Amount", "مقدار")}</th>
                  <th className="px-5 py-3 font-bold">{bi(l, "Balance after", "موجودی بعد")}</th>
                  <th className="px-5 py-3 font-bold">{bi(l, "Date", "تاریخ")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-950/[0.05] dark:divide-white/[0.06]">
                {result.items.map((row) => (
                  <tr key={row.id} className="text-ink-800 dark:text-ink-200">
                    <td className="px-5 py-3">
                      <p className="font-bold text-ink-900 dark:text-white">{row.userName}</p>
                      <p className="text-[0.68rem] text-ink-400">{row.userEmail}</p>
                    </td>
                    <td className="px-5 py-3 font-semibold">{row.type.replace(/_/g, " ")}</td>
                    <td className="px-5 py-3 font-extrabold text-rose-600 dark:text-rose-300">{row.amount > 0 ? "+" : ""}{formatNumber(row.amount, l)}</td>
                    <td className="px-5 py-3 font-bold">{formatNumber(row.balanceAfter, l)}</td>
                    <td className="px-5 py-3 text-[0.78rem] text-ink-500 dark:text-ink-400">{formatDateTime(row.createdAt, l)}</td>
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
