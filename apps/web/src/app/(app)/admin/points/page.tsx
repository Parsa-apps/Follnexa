import { Coins, ShieldCheck } from "lucide-react";
import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { requirePageAdmin } from "@/lib/page-auth";
import { adminTransactions } from "@/server/services/admin";
import { getLocale } from "@/i18n/server";
import { bi } from "@/lib/i18n";
import { formatDateTime, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Alert, Badge, Button, Card, EmptyState, Field, Input, Select, StatCard, Textarea } from "@/components/ui";
import { adjustUserPoints } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Administration" };

type Search = { page?: string };

const TYPES = ["signup_bonus", "referral_reward", "order_spend", "order_earning", "refund", "campaign_escrow", "campaign_reward", "campaign_refund", "admin_adjustment", "dispute_refund"] as const;

export default async function AdminPointsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [locale, user, params] = await Promise.all([getLocale(), requirePageAdmin("/admin/points"), searchParams]);
  const l = locale as Locale;
  const page = Math.max(1, Number(params.page) || 1);
  const result = adminTransactions(getDb(), { page, pageSize: 25 });
  const users = getDb().prepare("SELECT id, name, email FROM users ORDER BY created_at DESC LIMIT 200").all() as unknown as {
    id: string;
    name: string;
    email: string;
  }[];

  return (
    <>
      <PageHeader
        locale={l}
        kicker={bi(l, "Points economy", "اقتصاد امتیاز")}
        title={bi(l, "Point ledger & adjustments", "دفتر امتیاز و اصلاحات")}
        description={bi(
          l,
          "Every ledger entry is immutable. Administrative adjustments are themselves audited and notify the affected user.",
          "هر رکورد دفتر امتیازی غیرقابل تغییر است. اصلاحات مدیریتی نیز ردیابی و همراه با اطلاع کاربر ثبت می‌شوند.",
        )}
        actions={<Badge tone="jade"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> {bi(l, "Server-validated ledger", "دفتر تأییدشده سمت سرور")}</Badge>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={bi(l, "Entries", "رکورد")} value={formatNumber(result.total, l)} icon={<Coins className="h-5 w-5" aria-hidden="true" />} tone="jade" />
        <StatCard label={bi(l, "Total credited", "کل اعتبار")} value={formatNumber(result.items.reduce((sum, row) => sum + Math.max(0, row.amount), 0), l)} icon={<Coins className="h-5 w-5" aria-hidden="true" />} tone="blue" />
        <StatCard label={bi(l, "Total debited", "کل کسر")} value={formatNumber(result.items.reduce((sum, row) => sum - Math.min(0, row.amount), 0), l)} icon={<Coins className="h-5 w-5" aria-hidden="true" />} tone="sand" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card className="overflow-hidden">
          <div className="border-b border-ink-950/[0.06] px-5 py-4 dark:border-white/[0.08]">
            <h2 className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{bi(l, "Ledger", "دفتر")}</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-start text-sm">
              <thead className="bg-ink-950/[0.03] text-xs uppercase tracking-wide text-ink-500 dark:bg-white/[0.03] dark:text-ink-400">
                <tr>
                  <th className="px-5 py-3 font-bold">{bi(l, "User", "کاربر")}</th>
                  <th className="px-5 py-3 font-bold">{bi(l, "Type", "نوع")}</th>
                  <th className="px-5 py-3 font-bold">{bi(l, "Amount", "مقدار")}</th>
                  <th className="px-5 py-3 font-bold">{bi(l, "Balance after", "موجودی بعد")} </th>
                  <th className="px-5 py-3 font-bold">{bi(l, "Date", "تاریخ")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-950/[0.05] dark:divide-white/[0.06]">
                {result.items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-ink-500 dark:text-ink-400">
                      <EmptyState icon={<Coins className="h-5 w-5" aria-hidden="true" />} title={bi(l, "No ledger entries yet", "هنوز رکوردی ثبت نشده")} />
                    </td>
                  </tr>
                ) : (
                  result.items.map((row) => (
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="font-display text-base font-extrabold text-ink-950 dark:text-white">{bi(l, "Admin adjustment", "اصلاح مدیر")}</h2>
            <form action={adjustUserPoints} className="mt-5 space-y-4">
              <Field label={bi(l, "User", "کاربر")} htmlFor="userId">
                <Select id="userId" name="userId" required defaultValue="">
                  <option value="" disabled>
                    {bi(l, "Select a user", "یک کاربر را انتخاب کنید")}
                  </option>
                  {users.map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.name} — {row.email}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={bi(l, "Amount", "مقدار")} htmlFor="amount" hint={bi(l, "Positive credits, negative debits.", "شارژ مثبت، کسر منفی.")}>
                <Input id="amount" name="amount" type="number" step="1" required />
              </Field>
              <Field label={bi(l, "Reason", "دلیل")} htmlFor="reason">
                <Textarea id="reason" name="reason" required defaultValue="" />
              </Field>
              <Button type="submit">{bi(l, "Apply adjustment", "اعمال اصلاح")}</Button>
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}
