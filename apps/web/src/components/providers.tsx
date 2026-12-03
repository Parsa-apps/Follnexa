"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Locale } from "@follnexa/core";
import { useRouter } from "next/navigation";
import { t, type MessageKey } from "@/i18n/messages";

type Theme = "light" | "dark";

interface I18nValue {
  locale: Locale;
  dir: "rtl" | "ltr";
  t: (key: MessageKey) => string;
  setLocale: (locale: Locale) => void;
}

interface ThemeValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggle: () => void;
}

interface ToastItem {
  id: number;
  message: string;
  kind: "success" | "error" | "info";
}

const I18nContext = createContext<I18nValue | null>(null);
const ThemeContext = createContext<ThemeValue | null>(null);
const ToastContext = createContext<{ push: (message: string, kind?: ToastItem["kind"]) => void } | null>(null);

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`;
}

export function Providers({
  locale,
  theme,
  children,
}: {
  locale: Locale;
  theme: Theme;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [currentLocale, setCurrentLocale] = useState<Locale>(locale);
  const [currentTheme, setCurrentTheme] = useState<Theme>(theme);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = currentLocale;
    root.dir = currentLocale === "fa" ? "rtl" : "ltr";
  }, [currentLocale]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", currentTheme === "dark");
    root.style.colorScheme = currentTheme;
  }, [currentTheme]);

  const setLocale = useCallback(
    (next: Locale) => {
      setCookie("follnexa_lang", next);
      setCurrentLocale(next);
      router.refresh();
    },
    [router],
  );

  const setTheme = useCallback((next: Theme) => {
    setCookie("follnexa_theme", next);
    setCurrentTheme(next);
  }, []);

  const push = useCallback((message: string, kind: ToastItem["kind"] = "info") => {
    const id = Date.now() + Math.random();
    setToasts((items) => [...items, { id, message, kind }]);
    window.setTimeout(() => setToasts((items) => items.filter((item) => item.id !== id)), 4200);
  }, []);

  const i18nValue = useMemo<I18nValue>(
    () => ({
      locale: currentLocale,
      dir: currentLocale === "fa" ? "rtl" : "ltr",
      t: (key: MessageKey) => t(currentLocale, key),
      setLocale,
    }),
    [currentLocale, setLocale],
  );

  const themeValue = useMemo<ThemeValue>(
    () => ({
      theme: currentTheme,
      setTheme,
      toggle: () => setTheme(currentTheme === "dark" ? "light" : "dark"),
    }),
    [currentTheme, setTheme],
  );

  return (
    <I18nContext.Provider value={i18nValue}>
      <ThemeContext.Provider value={themeValue}>
        <ToastContext.Provider value={{ push }}>
          {children}
          <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4" aria-live="polite">
            {toasts.map((toast) => (
              <div
                key={toast.id}
                className={`pointer-events-auto max-w-md rounded-2xl border px-4 py-3 text-sm shadow-lift backdrop-blur-xl ${
                  toast.kind === "error"
                    ? "border-rose-300/40 bg-rose-950/90 text-rose-50"
                    : toast.kind === "success"
                      ? "border-jade-300/40 bg-jade-950/90 text-jade-50"
                      : "border-white/10 bg-ink-900/90 text-ink-50"
                }`}
              >
                {toast.message}
              </div>
            ))}
          </div>
        </ToastContext.Provider>
      </ThemeContext.Provider>
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside Providers");
  return value;
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be used inside Providers");
  return value;
}

export function useToast() {
  const value = useContext(ToastContext);
  if (!value) throw new Error("useToast must be used inside Providers");
  return value;
}
