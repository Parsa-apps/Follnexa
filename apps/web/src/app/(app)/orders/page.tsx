import Link from "next/link";
import { ArrowRight, ClipboardList, Coins, PackageCheck } from "lucide-react";
import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { requirePageUser } from "@/lib/page-auth";
import { listOrders } from "@/server/services/marketplace";
import { getLocale } from "@/i18n/server";
import { bi, statusName } from "@/lib/i18n";
import { formatDate, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Avatar, Badge, Card, EmptyState, StatusBadge, buttonStyles } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Orders" };

type Search = { scope?: string };
type Scope = "all" | "buying" | "selling";

const SCOPES: Scope[] = ["all", "buying", "selling"];

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [locale, user, params] = await Promise.all([getLocale(), requirePageUser("/orders"), searchParams]);
  const l = locale as Locale;
  const scope: Scope = SCOPES.includes(params.scope as Scope) ? (params.scope as Scope) : "all";
  const orders = listOrders(getDb(), user.id, user.role, scope);

  const buying = orders.filter((order) => order.buyerId === user.id).length;
  const selling = orders.filter((order) => order.sellerId === user.id).length;
  const open = orders.filter((order) => ["pending", "in_progress", "delivered", "disputed"].includes(order.status)).length;

  const tabs: { scope: Scope; label: string; count: number }[] = [
    { scope: "all", label: bi(l, "All", "همه"), count: buying + selling },
    { scope: "buying", label: bi(l, "Buying", "خرید"), count: buying },
    { scope: "selling", label: bi(l, "Selling", "فروش"), count: selling },
  ];

  return (
    <>
      <PageHeader
        locale={l}
        kicker={bi(l, "Orders", "سفارش‌ها")}
        title={bi(l, "Track every engagement", "پیگیری هر همکاری")}
        description={bi(
          l,
          "Escrow-protected orders with an auditable status history. No payment is released until work is accepted.",
          "سفارش‌های امانی با تاریخچه وضعیت قابل حسابرسی. تا تأیید کار، پرداختی آزاد نمی‌شود.",
        )}
        actions={<Badge tone="blue"><PackageCheck className="h-3.5 w-3.5" aria-hidden="true" /> {formatNumber(open, l)} {bi(l, "open", "باز")}</Badge>}
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <Link
            key={tab.scope}
            href={tab.scope === "all" ? "/orders" : `/orders?scope=${tab.scope}`}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
              scope === tab.scope
                ? "bg-ink-950 text-white dark:bg-white dark:text-ink-950"
                : "border border-ink-200 text-ink-600 hover:bg-ink-950/5 dark:border-white/10 dark:text-ink-300 dark:hover:bg-white/10"
            }`}
            aria-current={scope === tab.scope ? "page" : undefined}
          >
            {tab.label}
            <span className="opacity-60">{formatNumber(tab.count, l)}</span>
          </Link>
        ))}
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-5 w-5" aria-hidden="true" />}
          title={bi(l, "No orders in this view", "سفارشی در این نما نیست")}
          description={bi(l, "Browse the marketplace to hire a specialist, or publish a service to start selling.", "برای استخدام متخصص به بازار بروید یا برای شروع فروش خدمت منتشر کنید.")}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/marketplace" className={buttonStyles({ size: "sm" })}>{bi(l, "Browse marketplace", "مشاهده بازار")}</Link>
              <Link href="/sell" className={buttonStyles({ variant: "secondary", size: "sm" })}>{bi(l, "Offer a service", "ارائه خدمت")}</Link>
            </div>
          }
        />
      ) : (
        <ul className="space-y-3">
          {orders.map((order) => {
            const isSeller = order.sellerId === user.id;
            const counterparty = isSeller ? order.buyerName : order.sellerName;
            return (
              <li key={order.id}>
                <Card className="p-4 transition hover:border-jade-500/40 hover:shadow-lift">
                  <Link href={`/orders/${order.id}`} className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <Avatar name={counterparty} size="md" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-extrabold text-ink-900 dark:text-white">{order.serviceTitle}</p>
                          <Badge tone={isSeller ? "sand" : "blue"}>{isSeller ? bi(l, "Selling", "فروش") : bi(l, "Buying", "خرید")}</Badge>
                        </div>
                        <p className="mt-1 text-[0.7rem] text-ink-500 dark:text-ink-400">
                          {isSeller ? bi(l, "Client", "مشتری") : bi(l, "Specialist", "متخصص")}: {counterparty}
                          {order.deadline ? ` · ${bi(l, "due", "مهلت")} ${formatDate(order.deadline, l)}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-end">
                        <p className="flex items-center justify-end gap-1 text-sm font-extrabold text-ink-900 dark:text-white">
                          <Coins className="h-3.5 w-3.5 text-sand-600" aria-hidden="true" />
                          {formatNumber(order.pricePoints, l)}
                        </p>
                        <p className="text-[0.62rem] text-ink-400">{formatDate(order.createdAt, l)}</p>
                      </div>
                      <StatusBadge status={order.status} label={statusName(l, order.status)} />
                      <ArrowRight className="h-4 w-4 text-ink-400" aria-hidden="true" />
                    </div>
                  </Link>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
