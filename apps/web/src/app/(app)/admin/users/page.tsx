import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import type { Locale, Role } from "@follnexa/core";
import { getDb } from "@/server/db";
import { requirePageAdmin } from "@/lib/page-auth";
import { listUsers } from "@/server/services/admin";
import { getLocale } from "@/i18n/server";
import { bi, roleName, statusName } from "@/lib/i18n";
import { formatDate, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Avatar, Badge, Button, Card, EmptyState, StatusBadge, buttonStyles } from "@/components/ui";
import { suspendUser, restoreUser, updateUserRole } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Administration" };

type Search = { q?: string; role?: string; status?: string; page?: string };

const STATUSES = ["active", "suspended"] as const;

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [locale, user, params] = await Promise.all([getLocale(), requirePageAdmin("/admin/users"), searchParams]);
  const l = locale as Locale;
  const q = params.q?.trim() || undefined;
  const roleParam = params.role ?? "";
  const role = (["member", "creator", "admin"] as const).includes(roleParam as Role) ? (roleParam as Role) : undefined;
  const status = (STATUSES as readonly string[]).includes(params.status ?? "") ? params.status : undefined;
  const page = Math.max(1, Number(params.page) || 1);
  const result = listUsers(getDb(), { q, role, status, page, pageSize: 12 });

  return (
    <>
      <PageHeader
        locale={l}
        kicker={bi(l, "Administration", "مدیریت پلتفرم")}
        title={bi(l, "Users", "کاربران")}
        description={bi(
          l,
          "Search, review and protect accounts. Suspensions revoke all sessions instantly and are written to the audit log.",
          "جستجو، بررسی و محافظت از حساب‌ها. تعلیق حساب بلافاصله همهٔ نشست‌ها را لغو می‌کند و به ردیابی ثبت می‌شود.",
        )}
        actions={
          <Badge tone="blue">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {formatNumber(result.total, l)} {bi(l, "users", "کاربران")}
          </Badge>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-950/[0.06] px-5 py-4 dark:border-white/[0.08]">
          <h2 className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{bi(l, "Account directory", "دایرکتوری حساب‌ها")}</h2>
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "member", "creator", "admin"] as const).map((option) => (
              <Link
                key={option}
                href={option === "all" ? "/admin/users" : `/admin/users?role=${option}`}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  (option === "all" && !role) || option === role
                    ? "bg-ink-950 text-white dark:bg-white dark:text-ink-950"
                    : "border border-ink-200 text-ink-600 hover:bg-ink-950/5 dark:border-white/10 dark:text-ink-300 dark:hover:bg-white/10"
                }`}
              >
                {option === "all" ? bi(l, "All", "همه") : roleName(l, option)}
              </Link>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-start text-sm">
            <thead className="bg-ink-950/[0.03] text-xs uppercase tracking-wide text-ink-500 dark:bg-white/[0.03] dark:text-ink-400">
              <tr>
                <th className="px-5 py-3 font-bold">{bi(l, "User", "کاربر")}</th>
                <th className="px-5 py-3 font-bold">{bi(l, "Role", "نقش")}</th>
                <th className="px-5 py-3 font-bold">{bi(l, "Status", "وضعیت")}</th>
                <th className="px-5 py-3 font-bold">{bi(l, "Points", "امتیاز")}</th>
                <th className="px-5 py-3 font-bold">{bi(l, "Joined", "عضویت")}</th>
                <th className="px-5 py-3 font-bold text-end">{bi(l, "Actions", "اقدامات")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-950/[0.05] dark:divide-white/[0.06]">
              {result.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-ink-500 dark:text-ink-400">
                    <EmptyState
                      icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
                      title={bi(l, "No users match", "کاربری مطابقت ندارد")}
                      description={bi(l, "Try adjusting the search filters.", "فیلترها را تغییر دهید.")}
                    />
                  </td>
                </tr>
              ) : (
                result.items.map((row) => (
                  <tr key={row.id} className="text-ink-800 dark:text-ink-200">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={row.name} src={null} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-bold text-ink-900 dark:text-white">{row.name}</p>
                          <p className="truncate text-[0.68rem] text-ink-400">{row.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <form action={updateUserRole} className="flex items-center gap-2">
                        <input type="hidden" name="userId" value={row.id} />
                        <label className="sr-only" htmlFor={`role-${row.id}`}>{bi(l, "Role", "نقش")}</label>
                        <select
                          id={`role-${row.id}`}
                          name="role"
                          defaultValue={row.role}
                          className="rounded-lg border border-ink-200 bg-white px-2 py-1.5 text-xs font-semibold text-ink-800 dark:border-white/10 dark:bg-ink-900 dark:text-ink-100"
                        >
                          <option value="member">{roleName(l, "member")}</option>
                          <option value="creator">{roleName(l, "creator")}</option>
                          <option value="admin">{roleName(l, "admin")}</option>
                        </select>
                        <Button variant="secondary" size="sm" type="submit">{bi(l, "Save", "ذخیره")}</Button>
                      </form>
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={row.status} label={statusName(l, row.status)} />
                    </td>
                    <td className="px-5 py-4 font-extrabold">{formatNumber(row.pointsBalance, l)}</td>
                    <td className="px-5 py-4 text-[0.78rem] text-ink-500 dark:text-ink-400">{formatDate(row.createdAt, l)}</td>
                    <td className="px-5 py-4 text-end">
                      {row.status === "suspended" ? (
                        <form action={restoreUser}>
                          <input type="hidden" name="userId" value={row.id} />
                          <Button variant="secondary" size="sm" type="submit">
                            {bi(l, "Restore", "بازیابی")}
                          </Button>
                        </form>
                      ) : (
                        <form action={suspendUser}>
                          <input type="hidden" name="userId" value={row.id} />
                          <input type="hidden" name="action" value="suspend" />
                          <Button variant="danger" size="sm" type="submit">
                            {bi(l, "Suspend", "تعلیق")}
                          </Button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-ink-950/[0.06] px-5 py-4 dark:border-white/[0.08]">
          <p className="text-xs text-ink-500 dark:text-ink-400">
            {bi(l, "Page", "صفحه")} {result.page} {bi(l, "of", "از")} {result.pages}
          </p>
          <div className="flex gap-2">
            {Array.from({ length: Math.min(5, result.pages) }, (_, index) => {
              const pageNumber = index + 1;
              const href = pageNumber === 1 ? "/admin/users" : `/admin/users?page=${pageNumber}`;
              const active = pageNumber === result.page;
              return (
                <Link
                  key={pageNumber}
                  href={href}
                  className={buttonStyles({ variant: active ? "primary" : "secondary", size: "sm" })}
                >
                  {pageNumber}
                </Link>
              );
            })}
          </div>
        </div>
      </Card>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/admin/transactions" className={buttonStyles({ variant: "secondary", size: "sm" })}>
          {bi(l, "Point ledger", "دفتر امتیاز")}
        </Link>
        <Link href="/admin/audit" className={buttonStyles({ variant: "secondary", size: "sm" })}>
          {bi(l, "Audit log", "سیستم ردیابی")}
        </Link>
        <Link href="/admin/security" className={buttonStyles({ variant: "secondary", size: "sm" })}>
          {bi(l, "Security events", "رویدادهای امنیتی")}
        </Link>
      </div>
    </>
  );
}
