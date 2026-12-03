import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarClock, Check, CircleDollarSign, Clock3, Megaphone, Send, ShieldCheck, UserCheck, Users, X } from "lucide-react";
import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { getSessionUser } from "@/server/auth";
import { getCampaign } from "@/server/services/campaigns";
import { getLocale } from "@/i18n/server";
import { bi, categoryName, statusName } from "@/lib/i18n";
import { formatDate, formatDateTime, formatNumber, timeAgo } from "@/lib/format";
import { PageHeader, GuestCallout } from "@/components/page-header";
import { CampaignApplyForm, CampaignUpdateForm } from "@/components/forms/campaign-forms";
import { ActionButton } from "@/components/action-button";
import { Avatar, Badge, Card, EmptyState, Progress, StatusBadge, buttonStyles } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function CampaignDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [locale, user] = await Promise.all([getLocale(), getSessionUser()]);
  const result = getCampaign(getDb(), id, user ? { id: user.id, role: user.role } : undefined);
  if (!result) notFound();
  const { campaign, applications, updates } = result;
  const isOwner = user?.id === campaign.brandId;
  const isAdmin = user?.role === "admin";
  const myApplication = user ? applications.find((application) => application.creatorId === user.id) : undefined;
  const accepted = applications.some((application) => application.status === "accepted");
  const canApply = Boolean(user && !isOwner && campaign.status === "open" && (!myApplication || myApplication.status === "withdrawn"));
  const canUpdate = Boolean(user && (isOwner || isAdmin || myApplication?.status === "accepted") && ["open", "in_progress"].includes(campaign.status));
  const canComplete = Boolean(user && (isOwner || isAdmin) && accepted && ["open", "in_progress"].includes(campaign.status));
  const canCancel = Boolean(user && (isOwner || isAdmin) && !["completed", "cancelled", "removed"].includes(campaign.status));
  const latestProgress = updates[0]?.progress ?? 0;

  return (
    <>
      <PageHeader
        locale={locale as Locale}
        kicker={categoryName(locale as Locale, campaign.category)}
        title={campaign.title}
        description={`${bi(locale as Locale, "by", "از طرف")} ${campaign.brandName}`}
        actions={<StatusBadge status={campaign.status} label={statusName(locale as Locale, campaign.status)} />}
      />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge tone="sand"><CircleDollarSign className="h-3.5 w-3.5" aria-hidden="true" /> {formatNumber(campaign.budgetPoints, locale as Locale)} {bi(locale as Locale, "points", "امتیاز")}</Badge>
              {campaign.deadline && <Badge tone="blue"><CalendarClock className="h-3.5 w-3.5" aria-hidden="true" /> {bi(locale as Locale, "Apply by", "مهلت")} {formatDate(campaign.deadline, locale as Locale)}</Badge>}
              <Badge tone="jade"><Users className="h-3.5 w-3.5" aria-hidden="true" /> {campaign.applicationsCount ?? 0} {bi(locale as Locale, "applications", "درخواست")}</Badge>
            </div>
            <h2 className="mt-5 font-display text-lg font-extrabold text-ink-950 dark:text-white">{bi(locale as Locale, "Campaign brief", "شرح کمپین")}</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-8 text-ink-600 dark:text-ink-300">{campaign.description}</p>
            <h3 className="mt-5 font-display text-sm font-extrabold text-ink-950 dark:text-white">{bi(locale as Locale, "Requirements", "شرایط")}</h3>
            <p className="mt-2 whitespace-pre-line text-sm leading-7 text-ink-600 dark:text-ink-300">{campaign.requirements}</p>
            <p className="mt-4 flex items-start gap-2 rounded-2xl bg-jade-50/70 p-3 text-[0.7rem] leading-5 text-jade-900 dark:bg-jade-400/10 dark:text-jade-100">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {bi(locale as Locale, "The budget is held in escrow. Payment is released to accepted creators when the campaign is completed, and unused budget returns to the brand.", "بودجه در امانت است. پرداخت هنگام تکمیل کمپین به کریتورهای پذیرفته‌شده آزاد و باقی بودجه به برند بازگردانده می‌شود.")}
            </p>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{bi(locale as Locale, "Progress & reporting", "پیشرفت و گزارش")}</h2>
              <span className="text-xs font-bold text-jade-700 dark:text-jade-300">{latestProgress}%</span>
            </div>
            <div className="mt-3"><Progress value={latestProgress} /></div>
            <p className="mt-2 text-[0.68rem] leading-5 text-ink-400">
              {bi(locale as Locale, "Manual, auditable updates. No scraped or automated Instagram metrics are used unless an official integration is configured.", "به‌روزرسانی دستی و قابل حسابرسی. هیچ متریک خودکار یا اسکرپ‌شده اینستاگرام استفاده نمی‌شود مگر اتصال رسمی پیکربندی شود.")}
            </p>
            {canUpdate && (
              <div className="mt-5 rounded-2xl border border-ink-950/[0.06] p-4 dark:border-white/[0.08]">
                <h3 className="mb-3 text-sm font-bold text-ink-800 dark:text-ink-100">{bi(locale as Locale, "Post an update", "ثبت به‌روزرسانی")}</h3>
                <CampaignUpdateForm locale={locale as Locale} campaignId={campaign.id} />
              </div>
            )}
            <ul className="mt-5 space-y-3">
              {updates.length === 0 && <li className="rounded-2xl border border-dashed border-ink-300/60 p-5 text-center text-xs text-ink-400 dark:border-white/10">{bi(locale as Locale, "No updates posted yet.", "هنوز به‌روزرسانی ثبت نشده است.")}</li>}
              {updates.map((update) => (
                <li key={update.id} className="rounded-2xl bg-ink-950/[0.02] p-4 dark:bg-white/[0.03]">
                  <div className="flex items-center justify-between gap-2 text-[0.65rem] text-ink-400">
                    <span className="font-bold text-ink-600 dark:text-ink-300">{update.authorName}</span>
                    <span>{timeAgo(update.createdAt, locale as Locale)}</span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-ink-600 dark:text-ink-300">{update.note}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <Progress value={update.progress} />
                    <span className="w-10 text-end text-[0.65rem] font-bold text-ink-500">{update.progress}%</span>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          {(isOwner || isAdmin) && (
            <Card className="p-6">
              <h2 className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{bi(locale as Locale, "Applications", "درخواست‌ها")}</h2>
              {applications.length === 0 ? (
                <div className="mt-4"><EmptyState title={bi(locale as Locale, "No applications yet", "هنوز درخواستی نیست")} icon={<Users className="h-5 w-5" aria-hidden="true" />} /></div>
              ) : (
                <ul className="mt-4 space-y-4">
                  {applications.map((application) => (
                    <li key={application.id} className="rounded-2xl border border-ink-950/[0.06] p-4 dark:border-white/[0.08]">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={application.creatorName} src={application.creatorAvatarUrl} size="sm" />
                          <div>
                            <Link href={`/creators/${application.creatorId}`} className="text-sm font-bold text-ink-900 hover:text-jade-700 dark:text-white dark:hover:text-jade-300">{application.creatorName}</Link>
                            <p className="text-[0.65rem] text-ink-400">{application.headline ?? ""}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={application.status} label={statusName(locale as Locale, application.status)} />
                          {application.status === "pending" && campaign.status === "open" && (
                            <>
                              <ActionButton endpoint={`/api/campaigns/${campaign.id}/actions`} body={{ action: "decide", applicationId: application.id, decision: "accepted" }} label={bi(locale as Locale, "Accept", "پذیرش")} icon={Check} variant="primary" successMessage={bi(locale as Locale, "Creator accepted.", "کریتور پذیرفته شد.")} />
                              <ActionButton endpoint={`/api/campaigns/${campaign.id}/actions`} body={{ action: "decide", applicationId: application.id, decision: "rejected" }} label={bi(locale as Locale, "Reject", "رد")} icon={X} variant="ghost" successMessage={bi(locale as Locale, "Application rejected.", "درخواست رد شد.")} />
                            </>
                          )}
                        </div>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-ink-600 dark:text-ink-300">{application.message}</p>
                      <p className="mt-2 text-[0.65rem] text-ink-400">{formatDateTime(application.createdAt, locale as Locale)}</p>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-5 flex flex-wrap gap-2 border-t border-ink-950/[0.06] pt-4 dark:border-white/[0.08]">
                {canComplete && <ActionButton endpoint={`/api/campaigns/${campaign.id}/actions`} body={{ action: "complete" }} label={bi(locale as Locale, "Complete & release escrow", "تکمیل و آزادسازی امانت")} icon={UserCheck} variant="primary" confirmText={bi(locale as Locale, "Release escrow to accepted creators and complete the campaign?", "امانت به کریتورهای پذیرفته‌شده آزاد و کمپین تکمیل شود؟")} successMessage={bi(locale as Locale, "Campaign completed.", "کمپین تکمیل شد.")} />}
                {canCancel && <ActionButton endpoint={`/api/campaigns/${campaign.id}/actions`} body={{ action: "cancel", reason: "Cancelled by owner" }} label={bi(locale as Locale, "Cancel campaign", "لغو کمپین")} icon={X} variant="danger" confirmText={bi(locale as Locale, "Cancel this campaign and refund unused escrow?", "کمپین لغو و باقی امانت بازپرداخت شود؟")} successMessage={bi(locale as Locale, "Campaign cancelled.", "کمپین لغو شد.")} />}
              </div>
            </Card>
          )}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-950 dark:text-white">
              <Megaphone className="h-4 w-4 text-jade-600 dark:text-jade-300" aria-hidden="true" />
              {bi(locale as Locale, "Creator application", "درخواست کریتور")}
            </h2>
            {!user ? (
              <GuestCallout
                locale={locale as Locale}
                title={bi(locale as Locale, "Sign in to apply", "برای درخواست وارد شوید")}
                body={bi(locale as Locale, "Create a free account and a creator profile to send a proposal.", "حساب رایگان و پروفایل کریتور بسازید تا پیشنهاد ارسال کنید.")}
                cta={<Link href={`/login?next=/campaigns/${campaign.id}`} className={buttonStyles({ size: "sm" })}>{bi(locale as Locale, "Sign in", "ورود")}</Link>}
              />
            ) : isOwner ? (
              <p className="mt-3 text-xs leading-6 text-ink-500 dark:text-ink-400">{bi(locale as Locale, "You own this campaign. Review applications and post progress updates.", "این کمپین متعلق به شماست. درخواست‌ها را بررسی و پیشرفت را ثبت کنید.")}</p>
            ) : myApplication && myApplication.status !== "withdrawn" ? (
              <div className="mt-3 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-ink-500 dark:text-ink-400">{bi(locale as Locale, "Your status", "وضعیت شما")}</span>
                  <StatusBadge status={myApplication.status} label={statusName(locale as Locale, myApplication.status)} />
                </div>
                <p className="text-xs leading-6 text-ink-500 dark:text-ink-400">{myApplication.message}</p>
                {myApplication.status === "pending" && (
                  <ActionButton endpoint={`/api/campaigns/${campaign.id}/actions`} body={{ action: "withdraw" }} label={bi(locale as Locale, "Withdraw application", "پس گرفتن درخواست")} variant="secondary" successMessage={bi(locale as Locale, "Application withdrawn.", "درخواست پس گرفته شد.")} />
                )}
              </div>
            ) : canApply ? (
              <div className="mt-3">
                <CampaignApplyForm locale={locale as Locale} campaignId={campaign.id} canApply={canApply} />
              </div>
            ) : (
              <p className="mt-3 text-xs leading-6 text-ink-500 dark:text-ink-400">{bi(locale as Locale, "This campaign is not accepting new applications.", "این کمپین درخواست جدید نمی‌پذیرد.")}</p>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-base font-extrabold text-ink-950 dark:text-white">{bi(locale as Locale, "Timeline", "زمان‌بندی")}</h2>
            <ul className="mt-3 space-y-3 text-xs text-ink-500 dark:text-ink-400">
              <li className="flex items-center gap-2"><Clock3 className="h-3.5 w-3.5" aria-hidden="true" /> {bi(locale as Locale, "Published", "انتشار")}: {formatDate(campaign.createdAt, locale as Locale)}</li>
              {campaign.deadline && <li className="flex items-center gap-2"><CalendarClock className="h-3.5 w-3.5" aria-hidden="true" /> {bi(locale as Locale, "Applications close", "پایان درخواست")}: {formatDate(campaign.deadline, locale as Locale)}</li>}
              <li className="flex items-center gap-2"><Send className="h-3.5 w-3.5" aria-hidden="true" /> {bi(locale as Locale, "Escrow", "امانت")}: {formatNumber(campaign.escrowPoints ?? campaign.budgetPoints, locale as Locale)} {bi(locale as Locale, "points", "امتیاز")}</li>
            </ul>
          </Card>
        </aside>
      </div>
    </>
  );
}
