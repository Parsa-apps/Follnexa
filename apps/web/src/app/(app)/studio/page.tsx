import { Archive, CalendarClock, CheckCircle2, FileText, PenLine } from "lucide-react";
import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { requirePageUser } from "@/lib/page-auth";
import { listContent, studioSummary } from "@/server/services/studio";
import { getLocale } from "@/i18n/server";
import { bi, statusName } from "@/lib/i18n";
import { formatDateTime, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { ActionButton } from "@/components/action-button";
import { ContentComposer, IdeasPanel } from "@/components/studio-tools";
import { Badge, Card, EmptyState, StatCard, StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Content studio" };

export default async function StudioPage() {
  const [locale, user] = await Promise.all([getLocale(), requirePageUser("/studio")]);
  const l = locale as Locale;
  const db = getDb();
  const summary = studioSummary(db, user.id);
  const items = listContent(db, user.id);

  return (
    <>
      <PageHeader
        locale={l}
        kicker={bi(l, "Content studio", "استودیو محتوا")}
        title={bi(l, "Plan content that earns trust", "محتوایی بسازید که اعتماد می‌آورد")}
        description={bi(
          l,
          "Generate original ideas, draft captions and schedule your own posting plan. Follnexa never asks for social passwords or automates engagement.",
          "ایده‌های اصیل بسازید، کپشن بنویسید و برنامه انتشار خود را زمان‌بندی کنید. فالنکسا هرگز رمز شبکه‌های اجتماعی نمی‌خواهد و تعامل را خودکار نمی‌کند.",
        )}
      />

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label={bi(l, "Drafts", "پیش‌نویس‌ها")} value={formatNumber(summary.drafts, l)} icon={<FileText className="h-5 w-5" aria-hidden="true" />} tone="sand" />
        <StatCard label={bi(l, "Scheduled", "زمان‌بندی‌شده")} value={formatNumber(summary.scheduled, l)} icon={<CalendarClock className="h-5 w-5" aria-hidden="true" />} tone="blue" />
        <StatCard label={bi(l, "Published", "منتشرشده")} value={formatNumber(summary.published, l)} icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />} tone="jade" />
        <StatCard label={bi(l, "Upcoming", "پیش‌رو")} value={formatNumber(summary.upcoming, l)} icon={<PenLine className="h-5 w-5" aria-hidden="true" />} tone="violet" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <IdeasPanel locale={l} />
          <ContentComposer locale={l} />
        </div>

        <aside className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{bi(l, "Your content", "محتوای شما")}</h2>
            <Badge tone="blue">{formatNumber(items.length, l)}</Badge>
          </div>
          {items.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" aria-hidden="true" />}
              title={bi(l, "Nothing saved yet", "هنوز چیزی ذخیره نشده")}
              description={bi(l, "Generate an idea or write a caption to start.", "یک ایده تولید کنید یا کپشن بنویسید تا شروع شود.")}
            />
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <li key={item.id}>
                  <Card className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="min-w-0 flex-1 text-sm font-extrabold text-ink-900 dark:text-white">{item.title}</p>
                      <StatusBadge status={item.status} label={statusName(l, item.status)} />
                    </div>
                    <p className="mt-1 line-clamp-3 whitespace-pre-line text-[0.7rem] leading-6 text-ink-500 dark:text-ink-400">{item.body || bi(l, "No caption yet.", "هنوز کپشنی نیست.")}</p>
                    {item.hashtags && <p className="mt-1 text-[0.6rem] text-jade-700 dark:text-jade-300">{item.hashtags}</p>}
                    <p className="mt-2 text-[0.6rem] text-ink-400">
                      {item.scheduledFor ? `${bi(l, "Scheduled", "زمان‌بندی")} ${formatDateTime(item.scheduledFor, l)}` : `${bi(l, "Updated", "به‌روزرسانی")} ${formatDateTime(item.updatedAt, l)}`}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {item.status !== "published" && (
                        <ActionButton
                          endpoint={`/api/content/${item.id}`}
                          method="PATCH"
                          body={{ status: "published" }}
                          label={bi(l, "Publish", "انتشار")}
                          icon={CheckCircle2}
                          successMessage={bi(l, "Marked as published.", "به‌عنوان منتشرشده ثبت شد.")}
                        />
                      )}
                      {item.status === "scheduled" && (
                        <ActionButton
                          endpoint={`/api/content/${item.id}`}
                          method="PATCH"
                          body={{ status: "draft" }}
                          label={bi(l, "Back to draft", "بازگشت به پیش‌نویس")}
                          successMessage={bi(l, "Moved to drafts.", "به پیش‌نویس منتقل شد.")}
                        />
                      )}
                      <ActionButton
                        endpoint={`/api/content/${item.id}`}
                        method="DELETE"
                        label={bi(l, "Archive", "بایگانی")}
                        icon={Archive}
                        variant="ghost"
                        confirmText={bi(l, "Archive this item?", "این مورد بایگانی شود؟")}
                        successMessage={bi(l, "Archived.", "بایگانی شد.")}
                      />
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
          <Card className="p-4">
            <p className="text-[0.68rem] leading-6 text-ink-500 dark:text-ink-400">
              {bi(
                l,
                "Content is yours. Follnexa stores drafts and schedules locally; you post them yourself on each platform.",
                "محتوا متعلق به شماست. فالنکسا پیش‌نویس‌ها و زمان‌بندی را ذخیره می‌کند؛ انتشار در هر پلتفرم را خودتان انجام می‌دهید.",
              )}
            </p>
          </Card>
        </aside>
      </div>
    </>
  );
}
