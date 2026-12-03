"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import type { Locale } from "@follnexa/core";
import { ApiClientError, apiFetch } from "@/lib/client-api";
import { bi } from "@/lib/i18n";
import { useToast } from "@/components/providers";
import { Alert, Button } from "@/components/ui";

export interface NotificationPrefs {
  orders: boolean;
  campaigns: boolean;
  marketing: boolean;
  account: boolean;
}

const KEYS: { key: keyof NotificationPrefs; en: string; fa: string; hintEn: string; hintFa: string }[] = [
  { key: "orders", en: "Order updates", fa: "به‌روزرسانی سفارش", hintEn: "Status changes, delivery and escrow events.", hintFa: "تغییر وضعیت، تحویل و رویدادهای امانی." },
  { key: "campaigns", en: "Campaigns", fa: "کمپین‌ها", hintEn: "New applications and progress reports.", hintFa: "درخواست‌های جدید و گزارش پیشرفت." },
  { key: "account", en: "Account & security", fa: "حساب و امنیت", hintEn: "Sign-ins, password changes and admin actions.", hintFa: "ورود، تغییر رمز و اقدامات مدیریتی." },
  { key: "marketing", en: "Product news", fa: "اخبار محصول", hintEn: "Optional tips and announcements. Off by default.", hintFa: "نکته‌ها و اطلاعیه‌های اختیاری. به‌طور پیش‌فرض خاموش." },
];

export function NotificationPreferences({ locale, initial }: { locale: Locale; initial: NotificationPrefs }) {
  const router = useRouter();
  const { push } = useToast();
  const [prefs, setPrefs] = useState<NotificationPrefs>(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setPending(true);
    setError(null);
    try {
      await apiFetch("/api/notification-preferences", { method: "PATCH", body: JSON.stringify(prefs) });
      push(bi(locale, "Preferences saved.", "تنظیمات ذخیره شد."), "success");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : bi(locale, "Request failed.", "درخواست ناموفق بود."));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}
      <ul className="space-y-2">
        {KEYS.map((item) => (
          <li key={item.key}>
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-ink-950/[0.03] p-3 dark:bg-white/[0.04]">
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={(event) => setPrefs((current) => ({ ...current, [item.key]: event.target.checked }))}
                className="mt-1 h-4 w-4 rounded border-ink-300 text-jade-600 focus:ring-jade-500"
              />
              <span className="min-w-0">
                <span className="block text-sm font-bold text-ink-800 dark:text-ink-100">{bi(locale, item.en, item.fa)}</span>
                <span className="block text-[0.68rem] leading-5 text-ink-500 dark:text-ink-400">{bi(locale, item.hintEn, item.hintFa)}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <Button type="button" size="sm" onClick={save} disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        {bi(locale, "Save preferences", "ذخیره تنظیمات")}
      </Button>
    </div>
  );
}
