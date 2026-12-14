import type { ReactNode } from "react";
import type { Locale } from "@follnexa/core";
import { getSessionUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { unreadNotificationCount } from "@/server/notify";
import { getLocale } from "@/i18n/server";
import { AppShell } from "@/components/app-shell";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export const dynamic = "force-dynamic";

/**
 * One layout, two modes: signed-in users get the application shell; guests can
 * still browse the public marketplace, creator profiles and campaigns.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const [locale, user] = await Promise.all([getLocale(), getSessionUser()]);
  if (user) {
    const unread = unreadNotificationCount(getDb(), user.id);
    return (
      <AppShell
        user={{
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatarUrl: user.avatarUrl,
          pointsBalance: user.pointsBalance,
        }}
        unread={unread}
      >
        {children}
      </AppShell>
    );
  }
  return (
    <div className="min-h-dvh bg-cream dark:bg-ink-950">
      <SiteHeader locale={locale as Locale} user={null} />
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto max-w-7xl px-4 pb-20 pt-8 outline-none sm:px-6 lg:px-8"
      >
        {children}
      </main>
      <SiteFooter locale={locale as Locale} />
    </div>
  );
}
