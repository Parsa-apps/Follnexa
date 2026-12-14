import Link from "next/link";
import type { Locale } from "@follnexa/core";
import { BadgeCheck, ShieldCheck, Sparkles, Wallet } from "lucide-react";
import { getLocale } from "@/i18n/server";
import { t } from "@/i18n/messages";
import { Logo } from "@/components/brand";
import { ThemeLanguageControls } from "@/components/theme-controls";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const locale: Locale = await getLocale();
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside
        aria-label={locale === "fa" ? "درباره فالنکسا" : "About Follnexa"}
        className="relative hidden overflow-hidden bg-ink-950 p-10 text-white lg:flex lg:flex-col lg:justify-between"
      >
        <div aria-hidden="true" className="pointer-events-none absolute -end-32 top-10 h-96 w-96 rounded-full bg-jade-500/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -start-24 bottom-0 h-80 w-80 rounded-full bg-sand-400/15 blur-3xl" />
        <div className="relative">
          <Link href="/" className="focus-ring inline-block rounded-xl">
            <Logo locale={locale} />
          </Link>
          <div className="mt-20 max-w-md">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[0.65rem] font-bold uppercase tracking-widest text-sand-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {t(locale, "app.tagline")}
            </span>
            <h2 className="mt-6 font-display text-4xl font-extrabold leading-tight">
              {locale === "fa" ? "رشد واقعی، با آدم‌های واقعی." : "Real growth, with real people."}
            </h2>
            <p className="mt-4 text-sm leading-7 text-ink-300">
              {locale === "fa"
                ? "فالنکسا یک فضای کاری امن برای خرید و فروش خدمات رشد قانونی است. پرداخت امانی، دفتر امتیاز شفاف و گزارش‌های قابل حسابرسی."
                : "Follnexa is a safe workspace for buying and selling legitimate growth services. Escrow payments, a transparent points ledger and auditable reporting."}
            </p>
          </div>
        </div>
        <ul role="list" className="relative grid gap-3">
          {[
            { icon: ShieldCheck, text: locale === "fa" ? "پرداخت امانی تا تأیید تحویل" : "Escrow until you approve delivery" },
            { icon: Wallet, text: locale === "fa" ? "دفتر امتیاز فقط از سمت سرور" : "Server-controlled points ledger" },
            { icon: BadgeCheck, text: locale === "fa" ? "بدون فالوور جعلی یا تعامل ساختگی" : "No fake followers or manufactured engagement" },
          ].map((item) => (
            <li key={item.text} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-xs font-semibold text-ink-200">
              <item.icon className="h-4 w-4 shrink-0 text-jade-300" aria-hidden="true" />
              {item.text}
            </li>
          ))}
        </ul>
      </aside>
      <main
        id="main"
        tabIndex={-1}
        className="relative flex min-h-dvh flex-col bg-cream px-4 py-6 outline-none sm:px-8 lg:px-12 dark:bg-ink-950"
      >
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="focus-ring rounded-xl lg:hidden" aria-label="Follnexa home">
            <Logo locale={locale} compact />
          </Link>
          <div className="ms-auto">
            <ThemeLanguageControls />
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md animate-fade-up">{children}</div>
        </div>
        <p className="text-center text-[0.65rem] text-ink-400">
          © {new Date().getFullYear()} Parsa Apps · {t(locale, "app.tagline")}
        </p>
      </main>
    </div>
  );
}
