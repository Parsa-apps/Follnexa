import type { ReactNode } from "react";
import { bi } from "@/lib/i18n";
import type { Locale } from "@follnexa/core";

export function PageHeader({
  locale,
  kicker,
  title,
  description,
  actions,
}: {
  locale: Locale;
  kicker?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl">
        {kicker && (
          <p className="mb-2 text-[0.65rem] font-extrabold uppercase tracking-[0.2em] text-jade-700 dark:text-jade-300">
            {kicker}
          </p>
        )}
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink-950 sm:text-3xl dark:text-white">{title}</h1>
        {description && <p className="mt-2 text-sm leading-6 text-ink-500 dark:text-ink-400">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-[0.7rem] font-semibold text-ink-400" aria-label="Breadcrumb">
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="inline-flex items-center gap-1.5">
          {index > 0 && <span aria-hidden="true">/</span>}
          {item.href ? (
            <a href={item.href} className="hover:text-jade-700 dark:hover:text-jade-300">
              {item.label}
            </a>
          ) : (
            <span className="text-ink-600 dark:text-ink-300">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function GuestCallout({ locale, title, body, cta }: { locale: Locale; title?: string; body?: string; cta?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-jade-600/20 bg-jade-50/70 p-6 dark:border-jade-400/20 dark:bg-jade-400/10">
      <p className="font-display text-lg font-extrabold text-ink-950 dark:text-white">
        {title ?? bi(locale, "Sign in to take part", "برای شرکت وارد شوید")}
      </p>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-600 dark:text-ink-300">
        {body ??
          bi(
            locale,
            "Browse freely. Ordering, applying to campaigns and publishing services require an account.",
            "مشاهده آزاد است. ثبت سفارش، درخواست کمپین و انتشار خدمت نیازمند حساب کاربری است.",
          )}
      </p>
      {cta && <div className="mt-4">{cta}</div>}
    </div>
  );
}
