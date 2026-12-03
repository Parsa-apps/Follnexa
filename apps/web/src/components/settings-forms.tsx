"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2, Upload } from "lucide-react";
import type { Locale, ServiceCategory } from "@follnexa/core";
import { SERVICE_CATEGORIES } from "@follnexa/core";
import { ApiClientError, apiFetch } from "@/lib/client-api";
import { bi, categoryName } from "@/lib/i18n";
import { useToast } from "@/components/providers";
import { Alert, Avatar, Button, Field, Input, Select, Textarea } from "@/components/ui";

function useSubmit() {
  const router = useRouter();
  const { push } = useToast();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, string>>({});

  async function run(request: () => Promise<unknown>, success: string, redirect?: string) {
    setPending(true);
    setError(null);
    setDetails({});
    try {
      await request();
      push(success, "success");
      if (redirect) router.push(redirect);
      router.refresh();
    } catch (cause) {
      if (cause instanceof ApiClientError) {
        setError(cause.message);
        setDetails(cause.details ?? {});
      } else {
        setError("Request failed.");
      }
    } finally {
      setPending(false);
    }
  }

  return { pending, error, details, run, router };
}

export function ProfileForm({
  locale,
  initial,
}: {
  locale: Locale;
  initial: { name: string; bio: string | null; city: string | null };
}) {
  const { pending, error, details, run } = useSubmit();
  const [name, setName] = useState(initial.name);
  const [bio, setBio] = useState(initial.bio ?? "");
  const [city, setCity] = useState(initial.city ?? "");

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void run(
          () => apiFetch("/api/profile", { method: "PATCH", body: JSON.stringify({ name, bio, city }) }),
          bi(locale, "Profile updated.", "پروفایل به‌روزرسانی شد."),
        );
      }}
    >
      {error && <Alert tone="error">{error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={bi(locale, "Display name", "نام نمایشی")} htmlFor="name" error={details.name}>
          <Input id="name" value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={60} required />
        </Field>
        <Field label={bi(locale, "City", "شهر")} htmlFor="city" error={details.city} optional={bi(locale, "optional", "اختیاری")}>
          <Input id="city" value={city} onChange={(event) => setCity(event.target.value)} maxLength={80} />
        </Field>
      </div>
      <Field label={bi(locale, "Bio", "درباره من")} htmlFor="bio" error={details.bio} hint={bi(locale, "Up to 500 characters. Avoid sharing private contact details.", "حداکثر ۵۰۰ کاراکتر. از اشتراک اطلاعات تماس خصوصی خودداری کنید.")}>
        <Textarea id="bio" value={bio} onChange={(event) => setBio(event.target.value)} maxLength={500} />
      </Field>
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        {bi(locale, "Save profile", "ذخیره پروفایل")}
      </Button>
    </form>
  );
}

export function AvatarUploader({ locale, name, avatarUrl }: { locale: Locale; name: string; avatarUrl: string | null }) {
  const { pending, error, run } = useSubmit();
  const inputRef = useRef<HTMLInputElement>(null);
  const [current, setCurrent] = useState(avatarUrl);

  return (
    <div className="space-y-3">
      {error && <Alert tone="error">{error}</Alert>}
      <div className="flex items-center gap-4">
        <Avatar name={name} src={current} size="lg" />
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const form = new FormData();
              form.set("avatar", file);
              void run(async () => {
                const result = await apiFetch<{ avatarUrl: string }>("/api/profile/avatar", { method: "POST", body: form });
                setCurrent(result.avatarUrl);
              }, bi(locale, "Avatar updated.", "تصویر پروفایل به‌روزرسانی شد."));
            }}
          />
          <Button type="button" variant="secondary" size="sm" onClick={() => inputRef.current?.click()} disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Upload className="h-4 w-4" aria-hidden="true" />}
            {bi(locale, "Upload image", "بارگذاری تصویر")}
          </Button>
          {current && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                void run(async () => {
                  await apiFetch("/api/profile/avatar", { method: "DELETE" });
                  setCurrent(null);
                }, bi(locale, "Avatar removed.", "تصویر حذف شد."))
              }
            >
              {bi(locale, "Remove", "حذف")}
            </Button>
          )}
        </div>
      </div>
      <p className="text-xs text-ink-500 dark:text-ink-400">{bi(locale, "JPEG, PNG or WebP up to 2 MB. Stored outside Git.", "JPEG، PNG یا WebP تا ۲ مگابایت. خارج از گیت ذخیره می‌شود.")}</p>
    </div>
  );
}

interface PortfolioItem {
  title: string;
  url?: string;
  description?: string;
}

export function CreatorProfileForm({
  locale,
  initial,
}: {
  locale: Locale;
  initial:
    | {
        headline: string;
        bio: string;
        categories: ServiceCategory[];
        portfolio: PortfolioItem[];
        followersRange: string;
        engagementRate: number;
      }
    | null;
}) {
  const { pending, error, details, run } = useSubmit();
  const [headline, setHeadline] = useState(initial?.headline ?? "");
  const [bio, setBio] = useState(initial?.bio ?? "");
  const [categories, setCategories] = useState<ServiceCategory[]>(initial?.categories ?? []);
  const [followersRange, setFollowersRange] = useState(initial?.followersRange ?? "<1k");
  const [engagementRate, setEngagementRate] = useState(initial?.engagementRate ?? 0);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>(initial?.portfolio ?? []);

  function toggleCategory(category: ServiceCategory) {
    setCategories((current) =>
      current.includes(category) ? current.filter((item) => item !== category) : current.length < 4 ? [...current, category] : current,
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void run(
          () =>
            apiFetch("/api/creators", {
              method: "PUT",
              body: JSON.stringify({
                headline,
                bio,
                categories,
                followersRange,
                engagementRate: Number(engagementRate),
                portfolio: portfolio.filter((item) => item.title.trim()),
              }),
            }),
          bi(locale, "Creator profile saved.", "پروفایل کریتور ذخیره شد."),
        );
      }}
    >
      {error && <Alert tone="error">{error}</Alert>}
      <Field label={bi(locale, "Headline", "عنوان")} htmlFor="headline" error={details.headline} hint={bi(locale, "Short positioning, e.g. “Short-form video editor for lifestyle brands”.", "جایگاه کوتاه، مثلاً «تدوینگر ویدیوی کوتاه برای برندهای لایف‌استایل».")}>
        <Input id="headline" value={headline} onChange={(event) => setHeadline(event.target.value)} minLength={3} maxLength={120} required />
      </Field>
      <Field label={bi(locale, "Creator bio", "زندگی‌نامه کریتور")} htmlFor="creator-bio" error={details.bio}>
        <Textarea id="creator-bio" value={bio} onChange={(event) => setBio(event.target.value)} minLength={10} maxLength={1200} required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={bi(locale, "Audience size", "اندازه مخاطب")} htmlFor="followers" error={details.followersRange}>
          <Select id="followers" value={followersRange} onChange={(event) => setFollowersRange(event.target.value)}>
            {["<1k", "1k-10k", "10k-50k", "50k-200k", "200k+"].map((value) => <option key={value} value={value}>{value}</option>)}
          </Select>
        </Field>
        <Field label={bi(locale, "Engagement rate (%)", "نرخ تعامل (٪)")} htmlFor="engagement" error={details.engagementRate}>
          <Input id="engagement" type="number" min={0} max={100} step="0.1" value={engagementRate} onChange={(event) => setEngagementRate(Number(event.target.value))} required />
        </Field>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-ink-800 dark:text-ink-100">{bi(locale, "Skills (max 4)", "مهارت‌ها (حداکثر ۴)")}</legend>
        <div className="flex flex-wrap gap-2">
          {SERVICE_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={categories.includes(category)}
              onClick={() => toggleCategory(category)}
              className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                categories.includes(category)
                  ? "border-jade-600 bg-jade-600 text-white"
                  : "border-ink-200 text-ink-600 hover:bg-ink-950/5 dark:border-white/10 dark:text-ink-300"
              }`}
            >
              {categoryName(locale, category)}
            </button>
          ))}
        </div>
        {details.categories && <p className="mt-1 text-xs text-rose-600" role="alert">{details.categories}</p>}
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-ink-800 dark:text-ink-100">{bi(locale, "Portfolio", "نمونه‌کارها")}</legend>
        <div className="space-y-2">
          {portfolio.map((item, index) => (
            <div key={index} className="grid gap-2 rounded-2xl border border-ink-950/[0.06] p-3 sm:grid-cols-[1fr_1fr_auto] dark:border-white/[0.08]">
              <Input
                aria-label={bi(locale, "Portfolio title", "عنوان نمونه‌کار")}
                placeholder={bi(locale, "Title", "عنوان")}
                value={item.title}
                maxLength={120}
                onChange={(event) => setPortfolio((current) => current.map((entry, i) => (i === index ? { ...entry, title: event.target.value } : entry)))}
              />
              <Input
                aria-label={bi(locale, "Portfolio URL", "لینک نمونه‌کار")}
                placeholder="https://"
                value={item.url ?? ""}
                onChange={(event) => setPortfolio((current) => current.map((entry, i) => (i === index ? { ...entry, url: event.target.value } : entry)))}
              />
              <Button type="button" variant="ghost" size="sm" onClick={() => setPortfolio((current) => current.filter((_, i) => i !== index))}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          ))}
          {portfolio.length < 8 && (
            <Button type="button" variant="secondary" size="sm" onClick={() => setPortfolio((current) => [...current, { title: "" }])}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {bi(locale, "Add work", "افزودن نمونه‌کار")}
            </Button>
          )}
        </div>
      </fieldset>
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        {bi(locale, "Save creator profile", "ذخیره پروفایل کریتور")}
      </Button>
    </form>
  );
}

export function PasswordForm({ locale }: { locale: Locale }) {
  const { pending, error, details, run } = useSubmit();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        setLocalError(null);
        if (newPassword !== confirm) {
          setLocalError(bi(locale, "Passwords do not match.", "رمزها یکسان نیستند."));
          return;
        }
        void run(async () => {
          await apiFetch("/api/auth/change-password", {
            method: "POST",
            body: JSON.stringify({ currentPassword, newPassword }),
          });
          setCurrentPassword("");
          setNewPassword("");
          setConfirm("");
        }, bi(locale, "Password changed.", "رمز عبور تغییر کرد."));
      }}
    >
      {(error || localError) && <Alert tone="error">{localError ?? error}</Alert>}
      <Field label={bi(locale, "Current password", "رمز فعلی")} htmlFor="current-password" error={details.currentPassword}>
        <Input id="current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={bi(locale, "New password", "رمز جدید")} htmlFor="new-password" error={details.newPassword} hint={bi(locale, "At least 8 characters with a letter and a number.", "حداقل ۸ کاراکتر شامل حرف و عدد.")}>
          <Input id="new-password" type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={8} required />
        </Field>
        <Field label={bi(locale, "Confirm password", "تأیید رمز")} htmlFor="confirm-password">
          <Input id="confirm-password" type="password" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} minLength={8} required />
        </Field>
      </div>
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        {bi(locale, "Change password", "تغییر رمز")}
      </Button>
    </form>
  );
}
