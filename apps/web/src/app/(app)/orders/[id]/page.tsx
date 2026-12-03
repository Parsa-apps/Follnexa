import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarClock, CheckCircle2, CircleDollarSign, Clock3, Coins, FileText, MessageSquare, ShieldCheck, Star } from "lucide-react";
import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { requirePageUser } from "@/lib/page-auth";
import { getOrder } from "@/server/services/marketplace";
import { getLocale } from "@/i18n/server";
import { bi, statusName } from "@/lib/i18n";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { OrderActions } from "@/components/order-actions";
import { Avatar, Badge, Card, Progress, StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

const STEPS = ["pending", "in_progress", "delivered", "completed"] as const;

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [locale, user] = await Promise.all([getLocale(), requirePageUser(`/orders/${id}`)]);
  const l = locale as Locale;
  const result = getOrder(getDb(), id, user);
  if (!result) notFound();
  const { order, events, dispute, review } = result;
  const relation = user.role === "admin" ? "admin" : order.buyerId === user.id ? "buyer" : "seller";
  const counterpartyName = relation === "buyer" ? order.sellerName : order.buyerName;
  const stepIndex = STEPS.indexOf(order.status as (typeof STEPS)[number]);
  const progress = order.status === "cancelled" ? 100 : stepIndex >= 0 ? ((stepIndex + 1) / STEPS.length) * 100 : 0;

  return (
    <>
      <PageHeader
        locale={l}
        kicker={`${bi(l, "Order", "سفارش")} #${order.id.slice(0, 8)}`}
        title={order.serviceTitle}
        description={`${bi(l, "With", "با")} ${counterpartyName} · ${bi(l, "created", "ایجاد")} ${formatDate(order.createdAt, l)}`}
        actions={<StatusBadge status={order.status} label={statusName(l, order.status)} />}
      />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{bi(l, "Order progress", "پیشرفت سفارش")}</h2>
              <span className="text-xs font-bold text-jade-700 dark:text-jade-300">{Math.round(progress)}%</span>
            </div>
            <div className="mt-3"><Progress value={progress} tone={order.status === "disputed" ? "rose" : order.status === "cancelled" ? "sand" : "jade"} /></div>
            <ol className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {STEPS.map((step, index) => {
                const reached = order.status !== "cancelled" && stepIndex >= 0 && index <= stepIndex;
                return (
                  <li key={step} className={`rounded-2xl border p-3 text-center text-[0.68rem] font-bold ${reached ? "border-jade-500/30 bg-jade-50 text-jade-800 dark:border-jade-400/30 dark:bg-jade-500/10 dark:text-jade-200" : "border-ink-950/[0.06] text-ink-400 dark:border-white/[0.08]"}`}>
                    <CheckCircle2 className={`mx-auto mb-1 h-4 w-4 ${reached ? "text-jade-600 dark:text-jade-300" : "text-ink-300 dark:text-ink-600"}`} aria-hidden="true" />
                    {statusName(l, step)}
                  </li>
                );
              })}
            </ol>
            <div className="mt-5 rounded-2xl bg-ink-950/[0.02] p-4 dark:bg-white/[0.03]">
              <h3 className="flex items-center gap-2 text-sm font-bold text-ink-800 dark:text-ink-100">
                <FileText className="h-4 w-4 text-jade-600 dark:text-jade-300" aria-hidden="true" />
                {bi(l, "Project brief", "شرح پروژه")}
              </h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-ink-600 dark:text-ink-300">{order.brief}</p>
            </div>
            {order.deadline && (
              <p className="mt-4 flex items-center gap-2 text-xs text-ink-500 dark:text-ink-400">
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
                {bi(l, "Delivery due", "مهلت تحویل")}: {formatDate(order.deadline, l)}
              </p>
            )}
          </Card>

          <Card className="p-6">
            <h2 className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{bi(l, "Action", "اقدام")}</h2>
            <p className="mt-1 text-xs leading-6 text-ink-500 dark:text-ink-400">
              {bi(
                l,
                "Escrow is released only when the buyer accepts delivery. Disputes are reviewed by an administrator.",
                "پرداخت امانی فقط با تأیید تحویل توسط خریدار آزاد می‌شود. اختلاف‌ها توسط مدیر بررسی می‌شوند.",
              )}
            </p>
            <div className="mt-4">
              <OrderActions orderId={order.id} locale={l} relation={relation} status={order.status} hasReview={order.hasReview} />
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{bi(l, "History", "تاریخچه")}</h2>
            {events.length === 0 ? (
              <p className="mt-3 text-xs text-ink-400">{bi(l, "No events yet.", "هنوز رویدادی ثبت نشده است.")}</p>
            ) : (
              <ol className="mt-4 space-y-4">
                {events.map((event) => (
                  <li key={event.id} className="relative border-s border-ink-950/[0.08] ps-5 dark:border-white/10">
                    <span className="absolute -start-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-jade-500" aria-hidden="true" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-ink-800 dark:text-ink-100">
                        {event.fromStatus ? `${statusName(l, event.fromStatus)} → ` : ""}{statusName(l, event.toStatus)}
                      </p>
                      <span className="text-[0.65rem] text-ink-400">{formatDateTime(event.createdAt, l)}</span>
                    </div>
                    <p className="mt-1 text-[0.68rem] text-ink-500 dark:text-ink-400">{event.actorName}{event.note ? ` · ${event.note}` : ""}</p>
                  </li>
                ))}
              </ol>
            )}
          </Card>

          {dispute && (
            <Card className="border-rose-500/20 p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-rose-700 dark:text-rose-300">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                {bi(l, "Dispute", "اختلاف")}
              </h2>
              <p className="mt-2 text-sm leading-7 text-ink-600 dark:text-ink-300">{dispute.reason}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusBadge status={dispute.status} label={statusName(l, dispute.status)} />
                {dispute.resolution && <span className="text-[0.68rem] text-ink-400">{dispute.resolution}</span>}
              </div>
            </Card>
          )}

          {review && (
            <Card className="p-6">
              <h2 className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{bi(l, "Your review", "نظر شما")}</h2>
              <p className="mt-2 flex items-center gap-1 text-sm font-bold text-sand-700 dark:text-sand-300">
                <Star className="h-4 w-4 fill-current" aria-hidden="true" /> {review.rating}/5
              </p>
              <p className="mt-2 text-sm leading-7 text-ink-600 dark:text-ink-300">{review.comment}</p>
            </Card>
          )}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5">
            <p className="text-[0.62rem] font-bold uppercase tracking-widest text-ink-400">{bi(l, "Payment breakdown", "جزئیات پرداخت")}</p>
            <div className="mt-3 space-y-2 text-sm">
              <Row label={bi(l, "Order price", "قیمت سفارش")} value={`${formatNumber(order.pricePoints, l)} ${bi(l, "points", "امتیاز")}`} icon={<Coins className="h-4 w-4 text-sand-600" aria-hidden="true" />} />
              <Row label={bi(l, "Platform fee", "کارمزد پلتفرم")} value={`${formatNumber(order.feePoints, l)}`} icon={<CircleDollarSign className="h-4 w-4 text-ink-400" aria-hidden="true" />} />
              <Row label={bi(l, "Seller receives", "دریافتی فروشنده")} value={`${formatNumber(order.sellerEarnings, l)}`} icon={<CheckCircle2 className="h-4 w-4 text-jade-600" aria-hidden="true" />} />
            </div>
            <p className="mt-4 flex items-start gap-2 rounded-2xl bg-jade-50/70 p-3 text-[0.68rem] leading-5 text-jade-900 dark:bg-jade-400/10 dark:text-jade-100">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {bi(l, "Held in escrow until the buyer accepts the delivery.", "تا تأیید تحویل توسط خریدار، مبلغ در امانت نگه داشته می‌شود.")}
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-3">
              <Avatar name={counterpartyName} size="md" />
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-ink-900 dark:text-white">{counterpartyName}</p>
                <p className="text-[0.65rem] text-ink-400">
                  {relation === "buyer" ? bi(l, "Specialist", "متخصص") : relation === "seller" ? bi(l, "Client", "مشتری") : bi(l, "Participant", "طرف سفارش")}
                </p>
              </div>
            </div>
            <div className="mt-4 space-y-2 text-xs text-ink-500 dark:text-ink-400">
              <p className="flex items-center gap-2"><Clock3 className="h-3.5 w-3.5" aria-hidden="true" /> {bi(l, "Last update", "آخرین به‌روزرسانی")}: {formatDateTime(order.updatedAt, l)}</p>
              <p className="flex items-center gap-2"><MessageSquare className="h-3.5 w-3.5" aria-hidden="true" /> {bi(l, "Contact happens inside the order timeline.", "ارتباط در تاریخچه سفارش ثبت می‌شود.")}</p>
            </div>
          </Card>

          <Link href="/orders" className="block text-center text-xs font-bold text-jade-700 hover:underline dark:text-jade-300">
            {bi(l, "Back to orders", "بازگشت به سفارش‌ها")}
          </Link>
        </aside>
      </div>
    </>
  );
}

function Row({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-2xl bg-ink-950/[0.03] px-3 py-2 dark:bg-white/[0.04]">
      <span className="flex items-center gap-2 text-xs text-ink-500 dark:text-ink-400">{icon}{label}</span>
      <span className="text-xs font-extrabold text-ink-900 dark:text-white">{value}</span>
    </div>
  );
}
