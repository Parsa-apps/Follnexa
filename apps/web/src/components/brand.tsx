import Link from "next/link";
import type { Locale } from "@follnexa/core";
import { cn } from "@/lib/format";

export function Mark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" role="img" aria-label="Follnexa" className={className}>
      <rect width="48" height="48" rx="14" fill="#0C1725" />
      <path d="M14 35V16a3 3 0 0 1 3-3h17" fill="none" stroke="#34CDA6" strokeWidth="5" strokeLinecap="round" />
      <path d="M14 24.5h12" fill="none" stroke="#E9D5A5" strokeWidth="5" strokeLinecap="round" />
      <circle cx="34" cy="33" r="5.5" fill="#DDBA74" />
      <path d="M25 37c3.8-.6 7-2.5 9.3-5.4" fill="none" stroke="#DDBA74" strokeWidth="1.6" strokeLinecap="round" opacity=".6" />
    </svg>
  );
}

export function Logo({
  locale = "en",
  className,
  compact = false,
}: {
  locale?: Locale;
  className?: string;
  compact?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Mark className={compact ? "h-9 w-9" : "h-10 w-10"} />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[1.05rem] font-extrabold tracking-[0.18em] text-ink-950 dark:text-white">
          FOLLNEXA
        </span>
        {!compact && (
          <span className="mt-1 text-[0.6rem] font-medium tracking-wide text-ink-500 dark:text-ink-300">
            {locale === "fa" ? "با هم رشد کنیم" : "Grow together"}
          </span>
        )}
      </span>
    </span>
  );
}

export function BrandLink({ locale, compact }: { locale: Locale; compact?: boolean }) {
  return (
    <Link href="/" aria-label="Follnexa home" className="rounded-xl focus-ring">
      <Logo locale={locale} compact={compact} />
    </Link>
  );
}
