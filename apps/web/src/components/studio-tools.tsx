"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lightbulb, Loader2, Save } from "lucide-react";
import type { ContentIdea, Locale } from "@follnexa/core";
import { ApiClientError, apiFetch } from "@/lib/client-api";
import { bi } from "@/lib/i18n";
import { useToast } from "@/components/providers";
import { Alert, Button, Card, Field, Input, Select, Textarea } from "@/components/ui";

type Goal = "reach" | "engagement" | "leads" | "sales" | "authority";
type Platform = "instagram" | "tiktok" | "linkedin" | "youtube" | "general";
type Tone = "friendly" | "professional" | "bold" | "educational";

const GOALS: { value: Goal; en: string; fa: string }[] = [
  { value: "reach", en: "Reach", fa: "دیده‌شدن" },
  { value: "engagement", en: "Engagement", fa: "تعامل" },
  { value: "leads", en: "Leads", fa: "سرنخ فروش" },
  { value: "sales", en: "Sales", fa: "فروش" },
  { value: "authority", en: "Authority", fa: "اعتبار" },
];
const PLATFORMS: { value: Platform; en: string; fa: string }[] = [
  { value: "instagram", en: "Instagram", fa: "اینستاگرام" },
  { value: "tiktok", en: "TikTok", fa: "تیک‌تاک" },
  { value: "linkedin", en: "LinkedIn", fa: "لینکدین" },
  { value: "youtube", en: "YouTube", fa: "یوتیوب" },
  { value: "general", en: "General", fa: "عمومی" },
];
const TONES: { value: Tone; en: string; fa: string }[] = [
  { value: "friendly", en: "Friendly", fa: "دوستانه" },
  { value: "professional", en: "Professional", fa: "حرفه‌ای" },
  { value: "bold", en: "Bold", fa: "جسورانه" },
  { value: "educational", en: "Educational", fa: "آموزشی" },
];

export function IdeasPanel({ locale }: { locale: Locale }) {
  const router = useRouter();
  const { push } = useToast();
  const [niche, setNiche] = useState("");
  const [audience, setAudience] = useState("");
  const [goal, setGoal] = useState<Goal>("engagement");
  const [platform, setPlatform] = useState<Platform>("instagram");
  const [tone, setTone] = useState<Tone>("friendly");
  const [pending, setPending] = useState(false);
  const [saving, setSaving] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ideas, setIdeas] = useState<ContentIdea[] | null>(null);

  async function generate(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const result = await apiFetch<{ ideas: ContentIdea[] }>("/api/studio/ideas", {
        method: "POST",
        body: JSON.stringify({ niche, audience, goal, platform, tone, locale }),
      });
      setIdeas(result.ideas);
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : bi(locale, "Could not generate ideas.", "تولید ایده ممکن نشد."));
    } finally {
      setPending(false);
    }
  }

  async function save(idea: ContentIdea, index: number) {
    setSaving(index);
    setError(null);
    try {
      await apiFetch("/api/content", {
        method: "POST",
        body: JSON.stringify({
          title: idea.title,
          body: `${idea.hook}\n\n${idea.outline.map((line, i) => `${i + 1}. ${line}`).join("\n")}\n\nCTA: ${idea.cta}`,
          hashtags: idea.hashtags.join(" "),
          status: "draft",
        }),
      });
      push(bi(locale, "Saved to drafts.", "در پیش‌نویس‌ها ذخیره شد."), "success");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : bi(locale, "Could not save the idea.", "ذخیره ایده ممکن نشد."));
    } finally {
      setSaving(null);
    }
  }

  return (
    <Card className="p-6">
      <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink-950 dark:text-white">
        <Lightbulb className="h-5 w-5 text-sand-500" aria-hidden="true" />
        {bi(locale, "Idea generator", "تولیدکننده ایده")}
      </h2>
      <p className="mt-1 text-xs leading-6 text-ink-500 dark:text-ink-400">
        {bi(
          locale,
          "Original prompts built from your niche and audience — with a clear hook, outline and call to action. No scraped content.",
          "پرامپت‌های اصیل بر اساس حوزه و مخاطب شما — با قلاب، ساختار و دعوت به اقدام مشخص. بدون محتوای کپی‌شده.",
        )}
      </p>
      <form onSubmit={generate} className="mt-4 space-y-3">
        {error && <Alert tone="error">{error}</Alert>}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={bi(locale, "Niche", "حوزه")} htmlFor="niche">
            <Input id="niche" value={niche} onChange={(event) => setNiche(event.target.value)} minLength={2} maxLength={80} required placeholder={bi(locale, "e.g. sustainable fashion", "مثلاً مد پایدار")} />
          </Field>
          <Field label={bi(locale, "Audience", "مخاطب")} htmlFor="audience">
            <Input id="audience" value={audience} onChange={(event) => setAudience(event.target.value)} minLength={2} maxLength={120} required placeholder={bi(locale, "e.g. small business owners", "مثلاً صاحبان کسب‌وکار کوچک")} />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label={bi(locale, "Goal", "هدف")} htmlFor="goal">
            <Select id="goal" value={goal} onChange={(event) => setGoal(event.target.value as Goal)}>
              {GOALS.map((item) => <option key={item.value} value={item.value}>{bi(locale, item.en, item.fa)}</option>)}
            </Select>
          </Field>
          <Field label={bi(locale, "Platform", "پلتفرم")} htmlFor="platform">
            <Select id="platform" value={platform} onChange={(event) => setPlatform(event.target.value as Platform)}>
              {PLATFORMS.map((item) => <option key={item.value} value={item.value}>{bi(locale, item.en, item.fa)}</option>)}
            </Select>
          </Field>
          <Field label={bi(locale, "Tone", "لحن")} htmlFor="tone">
            <Select id="tone" value={tone} onChange={(event) => setTone(event.target.value as Tone)}>
              {TONES.map((item) => <option key={item.value} value={item.value}>{bi(locale, item.en, item.fa)}</option>)}
            </Select>
          </Field>
        </div>
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Lightbulb className="h-4 w-4" aria-hidden="true" />}
          {bi(locale, "Generate ideas", "تولید ایده")}
        </Button>
      </form>

      {ideas && (
        <ul className="mt-5 space-y-3">
          {ideas.map((idea, index) => (
            <li key={`${idea.title}-${index}`} className="rounded-2xl border border-ink-950/[0.06] p-4 dark:border-white/[0.08]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-extrabold text-ink-900 dark:text-white">{idea.title}</p>
                <span className="rounded-full bg-sand-100 px-2.5 py-1 text-[0.6rem] font-bold text-sand-800 dark:bg-sand-400/10 dark:text-sand-200">{idea.format}</span>
              </div>
              <p className="mt-2 text-xs italic leading-6 text-ink-600 dark:text-ink-300">“{idea.hook}”</p>
              <ol className="mt-2 list-inside list-decimal space-y-1 text-[0.7rem] leading-6 text-ink-500 dark:text-ink-400">
                {idea.outline.map((line, i) => <li key={i}>{line}</li>)}
              </ol>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[0.62rem] text-ink-400">{idea.hashtags.join(" ")}</p>
                <Button type="button" variant="secondary" size="sm" onClick={() => save(idea, index)} disabled={saving !== null}>
                  {saving === index ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
                  {bi(locale, "Save draft", "ذخیره پیش‌نویس")}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function ContentComposer({ locale }: { locale: Locale }) {
  const router = useRouter();
  const { push } = useToast();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [status, setStatus] = useState<"draft" | "scheduled" | "published">("draft");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await apiFetch("/api/content", {
        method: "POST",
        body: JSON.stringify({
          title,
          body,
          hashtags,
          status,
          scheduledFor: status === "scheduled" ? new Date(scheduledFor).toISOString() : "",
        }),
      });
      push(bi(locale, "Content saved.", "محتوا ذخیره شد."), "success");
      setTitle("");
      setBody("");
      setHashtags("");
      setScheduledFor("");
      setStatus("draft");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : bi(locale, "Could not save content.", "ذخیره محتوا ممکن نشد."));
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="p-6">
      <h2 className="font-display text-lg font-extrabold text-ink-950 dark:text-white">{bi(locale, "New content", "محتوای جدید")}</h2>
      <p className="mt-1 text-xs leading-6 text-ink-500 dark:text-ink-400">{bi(locale, "Write a caption or plan a post. Nothing is published automatically to third-party platforms.", "کپشن بنویسید یا پست را برنامه‌ریزی کنید. هیچ‌چیز به‌صورت خودکار در پلتفرم‌های خارجی منتشر نمی‌شود.")}</p>
      <form onSubmit={submit} className="mt-4 space-y-3">
        {error && <Alert tone="error">{error}</Alert>}
        <Field label={bi(locale, "Title", "عنوان")} htmlFor="content-title">
          <Input id="content-title" value={title} onChange={(event) => setTitle(event.target.value)} minLength={2} maxLength={140} required />
        </Field>
        <Field label={bi(locale, "Caption / script", "کپشن / متن")} htmlFor="content-body">
          <Textarea id="content-body" value={body} onChange={(event) => setBody(event.target.value)} maxLength={5000} rows={5} />
        </Field>
        <Field label={bi(locale, "Hashtags", "هشتگ‌ها")} htmlFor="content-tags" optional={bi(locale, "optional", "اختیاری")}>
          <Input id="content-tags" value={hashtags} onChange={(event) => setHashtags(event.target.value)} maxLength={500} placeholder="#follnexa #creator" />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={bi(locale, "Status", "وضعیت")} htmlFor="content-status">
            <Select id="content-status" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
              <option value="draft">{bi(locale, "Draft", "پیش‌نویس")}</option>
              <option value="scheduled">{bi(locale, "Scheduled", "زمان‌بندی‌شده")}</option>
              <option value="published">{bi(locale, "Published", "منتشرشده")}</option>
            </Select>
          </Field>
          {status === "scheduled" && (
            <Field label={bi(locale, "Publish at", "زمان انتشار")} htmlFor="content-date">
              <Input id="content-date" type="datetime-local" value={scheduledFor} onChange={(event) => setScheduledFor(event.target.value)} required />
            </Field>
          )}
        </div>
        <Button type="submit" size="sm" disabled={pending || (status === "scheduled" && !scheduledFor)}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          {bi(locale, "Save content", "ذخیره محتوا")}
        </Button>
      </form>
    </Card>
  );
}
