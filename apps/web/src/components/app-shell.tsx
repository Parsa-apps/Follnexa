"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Bell,
  ClipboardList,
  Coins,
  Gift,
  LayoutDashboard,
  Megaphone,
  Menu,
  PenLine,
  PlusCircle,
  Search,
  Settings,
  ShieldCheck,
  Store,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@follnexa/core";
import { cn } from "@/lib/format";
import { BrandLink } from "./brand";
import { Avatar } from "./ui";
import { useI18n } from "./providers";
import { ThemeLanguageControls } from "./theme-controls";
import { LogoutButton } from "./logout-button";

interface ShellUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl: string | null;
  pointsBalance: number;
}

interface NavItem {
  href: string;
  labelKey:
    | "nav.dashboard"
    | "nav.marketplace"
    | "nav.creators"
    | "nav.campaigns"
    | "nav.orders"
    | "nav.studio"
    | "nav.points"
    | "nav.referrals"
    | "nav.notifications"
    | "nav.settings"
    | "nav.admin"
    | "nav.sell";
  icon: LucideIcon;
  badge?: number;
}

export function AppShell({
  user,
  unread,
  children,
}: {
  user: ShellUser;
  unread: number;
  children: React.ReactNode;
}) {
  const { t, locale } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");

  const main: NavItem[] = [
    { href: "/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
    { href: "/marketplace", labelKey: "nav.marketplace", icon: Store },
    { href: "/creators", labelKey: "nav.creators", icon: Users },
    { href: "/campaigns", labelKey: "nav.campaigns", icon: Megaphone },
    { href: "/orders", labelKey: "nav.orders", icon: ClipboardList },
    { href: "/studio", labelKey: "nav.studio", icon: PenLine },
  ];
  const account: NavItem[] = [
    { href: "/points", labelKey: "nav.points", icon: Coins },
    { href: "/referrals", labelKey: "nav.referrals", icon: Gift },
    { href: "/notifications", labelKey: "nav.notifications", icon: Bell, badge: unread },
    { href: "/settings", labelKey: "nav.settings", icon: Settings },
  ];
  if (user.role === "admin") {
    account.push({ href: "/admin", labelKey: "nav.admin", icon: ShieldCheck });
  }

  const isActive = (href: string) => pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));

  const NavLink = ({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) => (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        "focus-ring group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
        isActive(item.href)
          ? "bg-jade-600 text-white shadow-soft dark:bg-jade-500 dark:text-ink-950"
          : "text-ink-600 hover:bg-ink-950/[0.04] hover:text-ink-900 dark:text-ink-300 dark:hover:bg-white/[0.06] dark:hover:text-white",
      )}
      aria-current={isActive(item.href) ? "page" : undefined}
    >
      <item.icon className="h-[1.15rem] w-[1.15rem] shrink-0" aria-hidden="true" />
      <span className="flex-1 truncate">{t(item.labelKey)}</span>
      {typeof item.badge === "number" && item.badge > 0 && (
        <span className={cn("rounded-full px-1.5 py-0.5 text-[0.6rem] font-extrabold", isActive(item.href) ? "bg-white/25" : "bg-rose-500 text-white")}>
          {item.badge > 99 ? "99+" : item.badge}
        </span>
      )}
    </Link>
  );

  const sidebarContent = (onNavigate?: () => void) => (
    <>
      <div className="px-4 pb-5 pt-5">
        <BrandLink locale={locale} />
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-6 scrollbar-thin" aria-label="Application">
        <div className="space-y-1">
          {main.map((item) => (
            <NavLink key={item.href} item={item} onNavigate={onNavigate} />
          ))}
        </div>
        <div>
          <p className="px-3 pb-2 text-[0.62rem] font-bold uppercase tracking-[0.18em] text-ink-400">
            {t("nav.settings")}
          </p>
          <div className="space-y-1">
            {account.map((item) => (
              <NavLink key={item.href} item={item} onNavigate={onNavigate} />
            ))}
          </div>
        </div>
        <Link
          href="/sell"
          onClick={onNavigate}
          className="focus-ring flex items-center gap-2 rounded-2xl border border-dashed border-jade-600/30 bg-jade-50/60 px-3 py-3 text-xs font-bold text-jade-800 transition hover:bg-jade-100 dark:border-jade-400/20 dark:bg-jade-400/10 dark:text-jade-200"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          {t("nav.sell")}
        </Link>
      </nav>
      <div className="border-t border-ink-950/[0.06] p-3 dark:border-white/[0.07]">
        <div className="flex items-center gap-3 rounded-2xl bg-ink-950/[0.03] p-2.5 dark:bg-white/[0.04]">
          <Avatar name={user.name} src={user.avatarUrl} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-extrabold text-ink-900 dark:text-white">{user.name}</p>
            <p className="truncate text-[0.62rem] text-ink-400">{user.email}</p>
          </div>
          <LogoutButton />
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-dvh bg-cream dark:bg-ink-950">
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-64 flex-col border-e border-ink-950/[0.06] bg-white/60 backdrop-blur-xl lg:flex dark:border-white/[0.07] dark:bg-ink-900/40">
        {sidebarContent()}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm" aria-label={t("common.close")} onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 start-0 flex w-72 max-w-[85vw] flex-col bg-cream shadow-lift dark:bg-ink-950">
            <button
              type="button"
              className="focus-ring absolute end-3 top-4 rounded-full p-2 text-ink-500 hover:bg-ink-950/5 dark:text-ink-300"
              onClick={() => setMobileOpen(false)}
              aria-label={t("common.close")}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            {sidebarContent(() => setMobileOpen(false))}
          </div>
        </div>
      )}

      <div className="lg:ps-64">
        <header className="sticky top-0 z-30 border-b border-ink-950/[0.06] bg-cream/85 backdrop-blur-xl dark:border-white/[0.07] dark:bg-ink-950/85">
          <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-3 sm:px-5 lg:px-8">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="focus-ring rounded-xl p-2 text-ink-600 hover:bg-ink-950/5 lg:hidden dark:text-ink-300 dark:hover:bg-white/10"
              aria-label={locale === "fa" ? "باز کردن منو" : "Open menu"}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                router.push(query.trim() ? `/marketplace?q=${encodeURIComponent(query.trim())}` : "/marketplace");
              }}
              className="relative hidden flex-1 sm:block sm:max-w-sm"
              role="search"
            >
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("common.search")}
                aria-label={t("common.search")}
                className="h-10 w-full rounded-full border border-ink-950/[0.08] bg-white/70 ps-9 pe-4 text-sm outline-none transition focus:border-jade-500 focus:ring-4 focus:ring-jade-500/10 dark:border-white/10 dark:bg-white/[0.05] dark:text-white"
              />
            </form>
            <div className="ms-auto flex items-center gap-1.5">
              <ThemeLanguageControls />
              <Link
                href="/notifications"
                className="relative rounded-full p-2 text-ink-500 hover:bg-ink-950/5 dark:text-ink-300 dark:hover:bg-white/10"
                aria-label={t("nav.notifications")}
              >
                <Bell className="h-5 w-5" aria-hidden="true" />
                {unread > 0 && (
                  <span className="absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[0.55rem] font-extrabold text-white">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </Link>
              <Link href="/points" className="hidden items-center gap-1 rounded-full bg-sand-100 px-3 py-1.5 text-xs font-extrabold text-sand-800 sm:inline-flex dark:bg-sand-400/10 dark:text-sand-200">
                <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                {new Intl.NumberFormat("en-US").format(user.pointsBalance)}
              </Link>
              <Link href="/settings" className="focus-ring rounded-full" aria-label={t("nav.settings")}>
                <Avatar name={user.name} src={user.avatarUrl} size="sm" />
              </Link>
            </div>
          </div>
        </header>

        <main id="main" className="mx-auto max-w-7xl px-3 pb-28 pt-6 sm:px-5 lg:px-8 lg:pb-12 lg:pt-9">
          {children}
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-950/[0.07] bg-cream/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden dark:border-white/[0.08] dark:bg-ink-950/95"
        aria-label="Mobile"
      >
        <div className="mx-auto flex max-w-md items-center justify-around px-2 py-1.5">
          {[main[0]!, main[1]!, main[4]!, main[5]!, account[3]!].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-w-14 flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[0.58rem] font-bold",
                isActive(item.href) ? "text-jade-700 dark:text-jade-300" : "text-ink-400",
              )}
              aria-current={isActive(item.href) ? "page" : undefined}
            >
              <item.icon className="h-5 w-5" aria-hidden="true" />
              {t(item.labelKey)}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
