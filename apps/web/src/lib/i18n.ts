import type { Locale } from "@follnexa/core";

/** Pick a bilingual string without adding a new message key for every label. */
export function bi(locale: Locale, en: string, fa: string): string {
  return locale === "fa" ? fa : en;
}

export function categoryName(locale: Locale, category: string): string {
  const names: Record<string, { en: string; fa: string }> = {
    "content-strategy": { en: "Content strategy", fa: "استراتژی محتوا" },
    design: { en: "Design", fa: "طراحی" },
    video: { en: "Video", fa: "ویدیو" },
    copywriting: { en: "Copywriting", fa: "کپی‌رایتینگ" },
    campaign: { en: "Campaigns", fa: "کمپین" },
    analytics: { en: "Analytics", fa: "تحلیل" },
    consulting: { en: "Consulting", fa: "مشاوره" },
    partnership: { en: "Partnerships", fa: "همکاری برند" },
  };
  const value = names[category];
  return value ? bi(locale, value.en, value.fa) : category;
}

export function statusName(locale: Locale, status: string): string {
  const names: Record<string, { en: string; fa: string }> = {
    pending: { en: "Pending", fa: "در انتظار" },
    in_progress: { en: "In progress", fa: "در حال انجام" },
    delivered: { en: "Delivered", fa: "تحویل شده" },
    completed: { en: "Completed", fa: "تکمیل شده" },
    cancelled: { en: "Cancelled", fa: "لغو شده" },
    disputed: { en: "Disputed", fa: "در اختلاف" },
    open: { en: "Open", fa: "باز" },
    active: { en: "Active", fa: "فعال" },
    paused: { en: "Paused", fa: "متوقف" },
    removed: { en: "Removed", fa: "حذف شده" },
    draft: { en: "Draft", fa: "پیش‌نویس" },
    scheduled: { en: "Scheduled", fa: "زمان‌بندی شده" },
    published: { en: "Published", fa: "منتشر شده" },
    archived: { en: "Archived", fa: "بایگانی" },
    rewarded: { en: "Rewarded", fa: "پاداش گرفته" },
    flagged: { en: "Under review", fa: "در بررسی" },
    void: { en: "Void", fa: "باطل" },
    suspended: { en: "Suspended", fa: "تعلیق شده" },
    accepted: { en: "Accepted", fa: "پذیرفته شده" },
    rejected: { en: "Rejected", fa: "رد شده" },
    withdrawn: { en: "Withdrawn", fa: "پس گرفته شده" },
    resolved_refund: { en: "Refunded", fa: "بازپرداخت شده" },
    resolved_release: { en: "Released", fa: "آزاد شده" },
  };
  const value = names[status];
  return value ? bi(locale, value.en, value.fa) : status.replace(/_/g, " ");
}

export function roleName(locale: Locale, role: string): string {
  const names: Record<string, { en: string; fa: string }> = {
    member: { en: "Member", fa: "عضو" },
    creator: { en: "Creator", fa: "کریتور" },
    admin: { en: "Administrator", fa: "مدیر" },
  };
  const value = names[role];
  return value ? bi(locale, value.en, value.fa) : role;
}
