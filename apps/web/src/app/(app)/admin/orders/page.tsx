import { ShieldCheck } from "lucide-react";
import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { requirePageAdmin } from "@/lib/page-auth";
import { adminDisputes, adminOrders } from "@/server/services/admin";
import { getLocale } from "@/i18n/server";
import { bi, statusName } from "@/lib/i18n";
import { formatDateTime, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Card, EmptyState, StatusBadge, buttonStyles } from "@/components/ui";
import { resolveDispute } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Administration" };

type Search = { status?: string };

const ORDER_STATUSES = ["pending", "in_progress", "delivered", "completed", "cancelled", "disputed"] as const;

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [locale, user, params] = await Promise.all([getLocale(), requirePageAdmin("/admin/orders"), searchParams]);
  const l = locale as Locale;
  const status = (ORDER_STATUSES as readonly string[]).includes(params.status ?? "") ? params.status : undefined;
  const orders = adminOrders(getDb());
  const disputes = adminDisputes(getDb());
  const open = orders.filter((order) => ["pending", "in_progress", "delivered", "disputed"].includes(order.status));

  const filtered = status ? orders.filter((order) => order.status === status) : orders;
  const openDisputes = disputes.filter((dispute) => dispute.status === "open");

  return (
    <>
      <PageHeader
        locale={l}
        kicker={bi(l, "Orders", "سفارش‌ها")}
        title={bi(l, "Order management", "مدیریت سفارش‌ها")}
        description={bi(
          l,
          "Escrow-first order operations. Disputes can be resolved with an escrow refund or a release to the seller.",
          "مدیریت سفارش‌ها با محور امانت. اختلاف‌ها با بازپرداخت از امانت یا آزادسازی به فروشنده قابل حل هستند.",
        )}
        actions={<Badge tone="blue"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> {open.length} {bi(l, "open", "باز")}</Badge>}
      />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card className="overflow-hidden">
          <div className="border-b border-ink-950/[0.06] px-5 py-4 dark:border-white/[0.08]">
            <h2 className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{bi(l, "Orders", "سفارش‌ها")}</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-start text-sm">
              <thead className="bg-ink-950/[0.03] text-xs uppercase tracking-wide text-ink-500 dark:bg-white/[0.03] dark:text-ink-400">
                <tr>
                  <th className="px-5 py-3 font-bold">{bi(l, "Order", "سفارش")}</th>
                  <th className="px-5 py-3 font-bold">{bi(l, "Service", "خدمت")}</th>
                  <th className="px-5 py-3 font-bold">{bi(l, "Parties", "طرفین")}</th>
                  <th className="px-5 py-3 font-bold">{bi(l, "Status", "وضعیت")}</th>
                  <th className="px-5 py-3 font-bold">{bi(l, "Value", "ارزش")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-950/[0.05] dark:divide-white/[0.06]">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-ink-500 dark:text-ink-400">
                      <EmptyState icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />} title={bi(l, "No orders found", "سفارشی یافت نشد")} />
                    </td>
                  </tr>
                ) : (
                  filtered.map((order) => (
                    <tr key={order.id} className="text-ink-800 dark:text-ink-200">
                      <td className="px-5 py-3 font-semibold">{order.id.slice(0, 8)}</td>
                      <td className="max-w-[220px] px-5 py-3 font-bold text-ink-900 dark:text-white">{order.serviceTitle}</td>
                      <td className="px-5 py-3 text-[0.78rem] text-ink-500 dark:text-ink-400">
                        {bi(l, "Buyer", "خریدار")}: {order.buyerName}
                        <br />
                        {bi(l, "Seller", "فروشنده")}: {order.sellerName}
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={order.status} label={statusName(l, order.status)} />
                      </td>
                      <td className="px-5 py-3 font-extrabold">{formatNumber(order.pricePoints, l)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="font-display text-base font-extrabold text-ink-950 dark:text-white">{bi(l, "Open disputes", "اختلافات باز")}</h2>
            {openDisputes.length === 0 ? (
              <p className="mt-3 text-xs leading-6 text-ink-500 dark:text-ink-400">{bi(l, "No open disputes. Queue is clear.", "هیچ اختلافی باز نیست.")}</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {openDisputes.slice(0, 8).map((dispute) => (
                  <li key={dispute.id} className="rounded-2xl border border-ink-950/[0.06] p-3 dark:border-white/[0.07]">
                    <p className="text-sm font-bold text-ink-900 dark:text-white">{dispute.serviceTitle}</p>
                    <p className="mt-1 text-[0.72rem] leading-5 text-ink-500 dark:text-ink-400">{dispute.reason}</p>
                    <form action={resolveDispute} className="mt-3 flex flex-wrap items-end gap-2">
                      <input type="hidden" name="disputeId" value={dispute.id} />
                      <div className="space-y-1">
                        <label className="text-[0.68rem] font-bold uppercase tracking-wide text-ink-400" htmlFor={`res-${dispute.id}`}>
                          {bi(l, "Resolution", "تصمیم")}
                        </label>
                        <select id={`res-${dispute.id}`} name="resolution" defaultValue="refund" className="rounded-2xl border border-ink-200 bg-white/80 px-3 py-2 text-sm outline-none focus:border-jade-500 dark:border-white/10 dark:bg-ink-950/50">
                          <option value="refund">{bi(l, "Refund buyer", "بازپرداخت خریدار")}</option>
                          <option value="release">{bi(l, "Release to seller", "آزادسازی به فروشنده")}</option>
                        </select>
                      </div>
                      <div className="min-w-44 flex-1 space-y-1">
                        <label className="text-[0.68rem] font-bold uppercase tracking-wide text-ink-400" htmlFor={`note-${dispute.id}`}>
                          {bi(l, "Note (optional)", "توضیح (اختیاری)")}
                        </label>
                        <input id={`note-${dispute.id}`} name="note" placeholder={bi(l, "Internal note", "توضیح داخلی")} className="w-full rounded-2xl border border-ink-200 bg-white/80 px-3 py-2 text-sm outline-none focus:border-jade-500 dark:border-white/10 dark:bg-ink-950/50" />
                      </div>
                      <Button type="submit" variant="primary" size="sm">{bi(l, "Resolve", "حل")}</Button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-base font-extrabold text-ink-950 dark:text-white">{bi(l, "Recent orders", "آخرین سفارش‌ها")}</h2>
            <ul className="mt-4 space-y-2">
              {orders.slice(0, 6).map((order) => (
                <li key={order.id} className="flex items-center justify-between gap-2 rounded-2xl bg-ink-950/[0.03] p-3 dark:bg-white/[0.04]">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink-900 dark:text-white">{order.serviceTitle}</p>
                    <p className="text-[0.68rem] text-ink-500 dark:text-ink-400">{formatDateTime(order.createdAt, l)}</p>
                  </div>
                  <StatusBadge status={order.status} label={statusName(l, order.status)} />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
