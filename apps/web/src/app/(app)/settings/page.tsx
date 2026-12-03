import Link from "next/link";
import { Monitor, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { listSessions } from "@/server/auth";
import { requirePageUser } from "@/lib/page-auth";
import { getCreator } from "@/server/services/creators";
import { getLocale } from "@/i18n/server";
import { bi } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { ActionButton } from "@/components/action-button";
import { AvatarUploader, CreatorProfileForm, PasswordForm, ProfileForm } from "@/components/settings-forms";
import { Badge, Card, buttonStyles } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [locale, user] = await Promise.all([getLocale(), requirePageUser("/settings")]);
  const l = locale as Locale;
  const db = getDb();
  const creator = getCreator(db, user.id);
  const sessions = listSessions(db, user.id);

  return (
    <>
      <PageHeader
        locale={l}
        kicker={bi(l, "Account", "حساب کاربری")}
        title={bi(l, "Settings & security", "تنظیمات و امنیت")}
        description={bi(
          l,
          "Manage your public identity, creator profile, password and active sessions. Security changes are always logged.",
          "هویت عمومی، پروفایل کریتور، رمز عبور و نشست‌های فعال خود را مدیریت کنید. تغییرات امنیتی همیشه ثبت می‌شوند.",
        )}
        actions={<Badge tone="jade"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> {bi(l, "Session-protected", "محافظت‌شده با نشست")}</Badge>}
      />

      <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink-950 dark:text-white">
              <UserRound className="h-5 w-5 text-jade-600 dark:text-jade-300" aria-hidden="true" />
              {bi(l, "Public profile", "پروفایل عمومی")}
            </h2>
            <div className="mt-4">
              <AvatarUploader locale={l} name={user.name} avatarUrl={user.avatarUrl} />
            </div>
            <div className="mt-6">
              <ProfileForm locale={l} initial={{ name: user.name, bio: user.bio, city: user.city }} />
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink-950 dark:text-white">
              <Sparkles className="h-5 w-5 text-violet-600 dark:text-violet-300" aria-hidden="true" />
              {bi(l, "Creator profile", "پروفایل کریتور")}
            </h2>
            <p className="mt-1 text-xs leading-6 text-ink-500 dark:text-ink-400">
              {bi(
                l,
                "Saving a creator profile publishes your skills so buyers can find and hire you. You can change these details at any time.",
                "با ذخیره پروفایل کریتور، مهارت‌های شما برای یافتن و استخدام توسط خریداران منتشر می‌شود. هر زمان می‌توانید تغییر دهید.",
              )}
            </p>
            <div className="mt-4">
              <CreatorProfileForm
                locale={l}
                initial={
                  creator
                    ? {
                        headline: creator.profile.headline,
                        bio: creator.profile.bio,
                        categories: creator.profile.categories,
                        portfolio: creator.profile.portfolio,
                        followersRange: creator.profile.followersRange,
                        engagementRate: creator.profile.engagementRate,
                      }
                    : null
                }
              />
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{bi(l, "Password", "رمز عبور")}</h2>
            <p className="mt-1 text-xs leading-6 text-ink-500 dark:text-ink-400">
              {bi(l, "Changing your password revokes all other sessions for your safety.", "تغییر رمز برای امنیت شما همه نشست‌های دیگر را باطل می‌کند.")}
            </p>
            <div className="mt-4">
              <PasswordForm locale={l} />
            </div>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-950 dark:text-white">
              <Monitor className="h-4 w-4 text-sky-600 dark:text-sky-300" aria-hidden="true" />
              {bi(l, "Active sessions", "نشست‌های فعال")}
            </h2>
            <p className="mt-1 text-[0.68rem] leading-5 text-ink-500 dark:text-ink-400">
              {bi(l, "If you do not recognize a device, revoke it and change your password.", "اگر دستگاهی را نمی‌شناسید، آن را باطل کنید و رمز را تغییر دهید.")}
            </p>
            <ul className="mt-3 space-y-2">
              {sessions.map((session) => {
                const isCurrent = session.id === user.sessionId;
                return (
                  <li key={session.id} className="rounded-2xl bg-ink-950/[0.03] p-3 dark:bg-white/[0.04]">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-bold text-ink-800 dark:text-ink-100">
                        {session.user_agent ? session.user_agent.slice(0, 48) : bi(l, "Unknown device", "دستگاه ناشناس")}
                      </p>
                      {isCurrent && <Badge tone="jade">{bi(l, "This device", "این دستگاه")}</Badge>}
                    </div>
                    <p className="mt-1 text-[0.62rem] text-ink-400">
                      {session.ip ?? "—"} · {formatDateTime(session.last_seen_at, l)}
                    </p>
                    {!isCurrent && (
                      <div className="mt-2">
                        <ActionButton
                          endpoint={`/api/sessions/${session.id}`}
                          method="DELETE"
                          label={bi(l, "Revoke", "باطل کردن")}
                          variant="ghost"
                          successMessage={bi(l, "Session revoked.", "نشست باطل شد.")}
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            {sessions.length > 1 && (
              <div className="mt-3">
                <ActionButton
                  endpoint="/api/sessions"
                  method="DELETE"
                  label={bi(l, "Revoke all other sessions", "باطل کردن همه نشست‌های دیگر")}
                  variant="danger"
                  confirmText={bi(l, "Sign out every other device?", "از همه دستگاه‌های دیگر خارج شویم؟")}
                  successMessage={bi(l, "Other sessions revoked.", "سایر نشست‌ها باطل شدند.")}
                />
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-base font-extrabold text-ink-950 dark:text-white">{bi(l, "Notifications", "اعلان‌ها")}</h2>
            <p className="mt-1 text-xs leading-6 text-ink-500 dark:text-ink-400">
              {bi(l, "Tune order, campaign and product updates.", "به‌روزرسانی‌های سفارش، کمپین و محصول را تنظیم کنید.")}
            </p>
            <Link href="/notifications" className={`${buttonStyles({ variant: "secondary", size: "sm" })} mt-3`}>
              {bi(l, "Notification preferences", "تنظیمات اعلان")}
            </Link>
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-base font-extrabold text-ink-950 dark:text-white">{bi(l, "Account details", "جزئیات حساب")}</h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2"><dt className="text-ink-400">{bi(l, "Email", "ایمیل")}</dt><dd className="truncate font-semibold text-ink-800 dark:text-ink-100">{user.email}</dd></div>
              <div className="flex items-center justify-between gap-2"><dt className="text-ink-400">{bi(l, "Role", "نقش")}</dt><dd className="font-semibold text-ink-800 dark:text-ink-100">{user.role}</dd></div>
              <div className="flex items-center justify-between gap-2"><dt className="text-ink-400">{bi(l, "Email status", "وضعیت ایمیل")}</dt><dd className="font-semibold text-ink-800 dark:text-ink-100">{user.emailVerified ? bi(l, "Verified", "تأییدشده") : bi(l, "Unverified", "تأییدنشده")}</dd></div>
              <div className="flex items-center justify-between gap-2"><dt className="text-ink-400">{bi(l, "Referral code", "کد دعوت")}</dt><dd className="font-mono font-semibold text-ink-800 dark:text-ink-100">{user.referralCode}</dd></div>
            </dl>
            {!user.emailVerified && (
              <Link href="/verify-email" className="mt-3 inline-block text-xs font-bold text-jade-700 hover:underline dark:text-jade-300">
                {bi(l, "Verify your email", "تأیید ایمیل")}
              </Link>
            )}
          </Card>
        </aside>
      </div>
    </>
  );
}
