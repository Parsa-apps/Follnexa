import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Locale } from "@follnexa/core";
import { bi } from "@/lib/i18n";
import { cn } from "@/lib/format";

export function Pagination({
  page,
  pages,
  locale,
  makeHref,
}: {
  page: number;
  pages: number;
  locale: Locale;
  makeHref: (page: number) => string;
}) {
  if (pages <= 1) return null;
  const Prev = locale === "fa" ? ChevronRight : ChevronLeft;
  const Next = locale === "fa" ? ChevronLeft : ChevronRight;
  return (
    <nav className="mt-8 flex items-center justify-center gap-2" aria-label={bi(locale, "Pagination", "صفحه‌بندی")}>
      <Link
        href={makeHref(Math.max(1, page - 1))}
        aria-disabled={page <= 1}
        className={cn(
          "focus-ring inline-flex h-10 items-center gap-1 rounded-full border border-ink-200 px-4 text-xs font-bold dark:border-white/10",
          page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-ink-950/5 dark:hover:bg-white/10",
        )}
      >
        <Prev className="h-4 w-4" aria-hidden="true" />
        {bi(locale, "Previous", "قبلی")}
      </Link>
      <span className="px-2 text-xs font-semibold text-ink-500 dark:text-ink-400">
        {page} / {pages}
      </span>
      <Link
        href={makeHref(Math.min(pages, page + 1))}
        aria-disabled={page >= pages}
        className={cn(
          "focus-ring inline-flex h-10 items-center gap-1 rounded-full border border-ink-200 px-4 text-xs font-bold dark:border-white/10",
          page >= pages ? "pointer-events-none opacity-40" : "hover:bg-ink-950/5 dark:hover:bg-white/10",
        )}
      >
        {bi(locale, "Next", "بعدی")}
        <Next className="h-4 w-4" aria-hidden="true" />
      </Link>
    </nav>
  );
}
