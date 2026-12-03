"use client";

import { Languages, Moon, Sun } from "lucide-react";
import { useI18n, useTheme } from "./providers";

export function ThemeLanguageControls({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, t } = useI18n();
  const { theme, toggle } = useTheme();
  return (
    <div className={`flex items-center gap-1 ${compact ? "" : "rounded-full border border-ink-950/10 bg-white/60 p-1 dark:border-white/10 dark:bg-white/5"}`}>
      <button
        type="button"
        onClick={() => setLocale(locale === "fa" ? "en" : "fa")}
        className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-ink-600 transition hover:bg-ink-950/5 dark:text-ink-300 dark:hover:bg-white/10"
        aria-label={t("common.language")}
        title={locale === "fa" ? "Switch to English" : "تغییر به فارسی"}
      >
        <Languages className="h-4 w-4" aria-hidden="true" />
        {locale === "fa" ? "EN" : "فا"}
      </button>
      <button
        type="button"
        onClick={toggle}
        className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-600 transition hover:bg-ink-950/5 dark:text-ink-300 dark:hover:bg-white/10"
        aria-label={theme === "dark" ? t("common.light") : t("common.dark")}
        title={theme === "dark" ? t("common.light") : t("common.dark")}
      >
        {theme === "dark" ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
      </button>
    </div>
  );
}
