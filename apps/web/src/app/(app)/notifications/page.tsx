import Link from "next/link";
import { Bell, Check, Megaphone, Package, ShieldAlert } from "lucide-react";
import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { requirePageUser } from "@/lib/page-auth";
import { getNotificationPreferences, listNotifications } from "@/server/services/account";
import { getLocale } from "@/i18n/server";
import { bi } from "@/lib/i18n";
import { timeAgo } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { ActionButton } from "@/components/action-button";
import { NotificationPreferences } from "@/components/notification-controls";
import { Badge, Card, EmptyState, buttonStyles } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Notifications" };

const ICONS = { order: Package, campaign: Megaphone, account: ShieldAlert } as const;

export default async function NotificationsPage() {
  const [locale, user] = await Promise.all([getLocale(), requirePageUser("/notifications")]);
  const l = locale as Locale;
  const db = getDb();
  const notifications = listNotifications(db, user.id);
  const prefs = getNotificationPreferences(db, user.id);
  const unread = notifications.filter((item) => !item.readAt).length;

  return (
    <>
      <PageHeader
        locale={l}
        kicker={bi(l, "Notifications", "اعلان‌ها")}
        title={bi(l, "Stay in the loop", "در جریان بمانید")}
        description={bi(l, "Order, campaign and account alerts — no noisy marketing unless you opt in.", "هشدارهای سفارش، کمپین و حساب — بدون تبلیغات مزاحم مگر اینکه خودتان بخواهید.")}
        actions={
          unread > 0 ? (
            <ActionButton endpoint="/api/notifications" method="POST" label={bi(l, "Mark all read", "همه خوانده شد")} icon={Check} successMessage={bi(l, "All notifications marked as read.", "همه اعلان‌ها خوانده شدند.")} />
          ) : (
            <Badge tone="jade">{bi(l, "All caught up", "همه خوانده شده")}</Badge>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        <Card className="overflow-hidden">
          {notifications.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Bell className="h-5 w-5" aria-hidden="true" />}
                title={bi(l, "No notifications yet", "هنوز اعلانی نیست")}
                description={bi(l, "Order and campaign activity will appear here.", "فعالیت سفارش و کمپین اینجا نمایش داده می‌شود.")}
              />
            </div>
          ) : (
            <ul className="divide-y divide-ink-950/[0.06] dark:divide-white/[0.08]">
              {notifications.map((item) => {
                const Icon = ICONS[item.type as keyof typeof ICONS] ?? Bell;
                const body = (
                  <div className="flex items-start gap-3">
                    <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${item.readAt ? "bg-ink-950/[0.04] text-ink-400 dark:bg-white/[0.05]" : "bg-jade-100 text-jade-700 dark:bg-jade-500/15 dark:text-jade-300"}`}>
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className={`text-sm ${item.readAt ? "font-semibold text-ink-600 dark:text-ink-300" : "font-extrabold text-ink-900 dark:text-white"}`}>{item.title}</p>
                        {!item.readAt && <span className="h-2 w-2 rounded-full bg-jade-500" aria-label={bi(l, "Unread", "خوانده‌نشده")} />}
                      </div>
                      <p className="mt-1 text-[0.72rem] leading-5 text-ink-500 dark:text-ink-400">{item.body}</p>
                      <p className="mt-1 text-[0.62rem] text-ink-400">{timeAgo(item.createdAt, l)}</p>
                    </div>
                    {!item.readAt && (
                      <ActionButton endpoint={`/api/notifications/${item.id}`} method="PATCH" label={bi(l, "Read", "خواندم")} variant="ghost" successMessage={bi(l, "Marked as read.", "خوانده شد.")} />
                    )}
                  </div>
                );
                return (
                  <li key={item.id} className={item.readAt ? "" : "bg-jade-50/40 dark:bg-jade-500/[0.04]"}>
                    <div className="px-5 py-4">
                      {item.href ? (
                        <Link href={item.href} className="block rounded-xl transition hover:opacity-90">
                          {body}
                        </Link>
                      ) : (
                        body
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-base font-extrabold text-ink-950 dark:text-white">{bi(l, "Notification preferences", "تنظیمات اعلان")}</h2>
          <p className="mt-1 text-xs leading-6 text-ink-500 dark:text-ink-400">{bi(l, "Choose what reaches you. Security alerts always stay on.", "انتخاب کنید چه چیزی دریافت کنید. هشدارهای امنیتی همیشه فعال‌اند.")}</p>
          <div className="mt-4">
            <NotificationPreferences locale={l} initial={prefs} />
          </div>
          <Link href="/settings" className={`${buttonStyles({ variant: "secondary", size: "sm" })} mt-4`}>
            {bi(l, "Account settings", "تنظیمات حساب")}
          </Link>
        </Card>
      </div>
    </>
  );
}
