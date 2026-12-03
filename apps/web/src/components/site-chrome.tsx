import Link from "next/link";
import { ArrowLeft, ArrowRight, LayoutDashboard } from "lucide-react";
import type { Locale } from "@follnexa/core";
import type { AuthUser } from "@/server/auth";
import { t } from "@/i18n/messages";
import { BrandLink } from "./brand";
import { ThemeLanguageControls } from "./theme-controls";
import { buttonStyles } from "./ui";

export function SiteHeader({ locale, user }: { locale: Locale; user: AuthUser | null }) {
  const Arrow = locale === "fa" ? ArrowLeft : ArrowRight;
  return (
    <header className="sticky top-0 z-40 border-b border-ink-950/[0.06] bg-cream/80 backdrop-blur-xl dark:border-white/[0.06] dark:bg-ink-950/80">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <BrandLink locale={locale} />
        <nav className="hidden items-center gap-6 text-sm font-semibold text-ink-600 lg:flex dark:text-ink-300" aria-label="Main">
          <Link className="focus-ring rounded-lg transition hover:text-jade-700 dark:hover:text-jade-300" href="/marketplace">
            {t(locale, "nav.marketplace")}
          </Link>
          <Link className="focus-ring rounded-lg transition hover:text-jade-700 dark:hover:text-jade-300" href="/creators">
            {t(locale, "nav.creators")}
          </Link>
          <Link className="focus-ring rounded-lg transition hover:text-jade-700 dark:hover:text-jade-300" href="/campaigns">
            {t(locale, "nav.campaigns")}
          </Link>
          <Link className="focus-ring rounded-lg transition hover:text-jade-700 dark:hover:text-jade-300" href="/#how">
            {locale === "fa" ? "چطور کار می‌کند" : "How it works"}
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeLanguageControls />
          {user ? (
            <Link href="/dashboard" className={buttonStyles({ size: "sm" })}>
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              {t(locale, "nav.dashboard")}
              <Arrow className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <>
              <Link href="/login" className={buttonStyles({ variant: "ghost", size: "sm", className: "hidden sm:inline-flex" })}>
                {t(locale, "nav.signin")}
              </Link>
              <Link href="/register" className={buttonStyles({ size: "sm" })}>
                {t(locale, "nav.register")}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ locale }: { locale: Locale }) {
  return (
    <footer className="border-t border-ink-950/[0.06] bg-ink-950 text-ink-200 dark:border-white/[0.06]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <BrandLink locale={locale} />
          <p className="mt-4 max-w-md text-sm leading-7 text-ink-400">
            {locale === "fa"
              ? "فالنکسا بازار خدمات رشد قانونی است: استراتژی، طراحی، ویدیو و کمپین واقعی. بدون فالوور جعلی، بدون تعامل ساختگی."
              : "Follnexa is a marketplace for legitimate growth work: real strategy, design, video and campaigns. No fake followers, no manufactured engagement."}
          </p>
          <p className="mt-4 text-xs text-ink-500">© {new Date().getFullYear()} PARSA APPS · FARSHAD PARSA</p>
        </div>
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-sand-300">{locale === "fa" ? "محصول" : "Product"}</p>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-white" href="/marketplace">{t(locale, "nav.marketplace")}</Link></li>
            <li><Link className="hover:text-white" href="/creators">{t(locale, "nav.creators")}</Link></li>
            <li><Link className="hover:text-white" href="/campaigns">{t(locale, "nav.campaigns")}</Link></li>
            <li><Link className="hover:text-white" href="/register">{t(locale, "nav.register")}</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-sand-300">{locale === "fa" ? "اعتماد" : "Trust"}</p>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-white" href="/#principles">{locale === "fa" ? "اصول پلتفرم" : "Platform principles"}</Link></li>
            <li><Link className="hover:text-white" href="/#how">{locale === "fa" ? "روند کار" : "How it works"}</Link></li>
            <li><a className="hover:text-white" href="mailto:support@follnexa.app">support@follnexa.app</a></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
