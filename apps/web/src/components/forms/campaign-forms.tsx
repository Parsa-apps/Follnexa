"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import type { Locale, ServiceCategory } from "@follnexa/core";
import { ApiClientError, apiFetch } from "@/lib/client-api";
import { bi, categoryName } from "@/lib/i18n";
import { useToast } from "@/components/providers";
import { Alert, Button, Field, Input, Select, Textarea } from "@/components/ui";

export function CampaignForm({ locale, balance }: { locale: Locale; balance: number }) {
  const router = useRouter();
  const { push } = useToast();
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "campaign" as ServiceCategory,
    budgetPoints: "500",
    deadline: "",
    requirements: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const budget = Number(form.budgetPoints) || 0;

  const categories: ServiceCategory[] = ["content-strategy", "design", "video", "copywriting", "campaign", "analytics", "consulting", "partnership"];

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setDetails({});
    try {
      const result = await apiFetch<{ campaign: { id: string } }>("/api/campaigns", {
        method: "POST",
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          category: form.category,
          budgetPoints: Number(form.budgetPoints),
          deadline: form.deadline || undefined,
          requirements: form.requirements,
        }),
      });
      push(bi(locale, "Campaign published. Budget is in escrow.", "کمپین منتشر شد. بودجه در امانت است."), "success");
      router.push(`/campaigns/${result.campaign.id}`);
      router.refresh();
    } catch (cause) {
      if (cause instanceof ApiClientError) {
        setError(cause.message);
        setDetails(cause.details ?? {});
      } else setError(bi(locale, "Request failed.", "درخواست ناموفق بود."));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      {error && <Alert tone="error">{error}</Alert>}
      <Field label={bi(locale, "Campaign title", "عنوان کمپین")} htmlFor="title" error={details.title}>
        <Input id="title" required minLength={5} maxLength={140} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={bi(locale, "Spring launch with 5 food creators", "کمپین بهاره با ۵ کریتور غذا")} />
      </Field>
      <Field label={bi(locale, "Brief", "شرح کمپین")} htmlFor="description" error={details.description} hint={bi(locale, "At least 30 characters.", "حداقل ۳۰ کاراکتر.")}>
        <Textarea id="description" required minLength={30} maxLength={3000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={bi(locale, "Category", "دسته‌بندی")} htmlFor="category" error={details.category}>
          <Select id="category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ServiceCategory })}>
            {categories.map((category) => <option key={category} value={category}>{categoryName(locale, category)}</option>)}
          </Select>
        </Field>
        <Field label={bi(locale, "Budget (points)", "بودجه (امتیاز)")} htmlFor="budget" error={details.budgetPoints}>
          <Input id="budget" type="number" min={100} max={100000} required value={form.budgetPoints} onChange={(e) => setForm({ ...form, budgetPoints: e.target.value })} />
        </Field>
        <Field label={bi(locale, "Apply by", "مهلت درخواست")} htmlFor="deadline" optional={bi(locale, "optional", "اختیاری")} error={details.deadline}>
          <Input id="deadline" type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
        </Field>
      </div>
      <Field label={bi(locale, "Requirements", "شرایط")} htmlFor="requirements" error={details.requirements} hint={bi(locale, "What must creators deliver, and what should they know?", "کریتورها چه چیزی باید تحویل دهند و چه نکاتی را بدانند؟")}>
        <Textarea id="requirements" required minLength={10} maxLength={1500} value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} />
      </Field>
      <div className="rounded-2xl bg-ink-950/[0.03] p-4 text-xs dark:bg-white/[0.04]">
        <div className="flex items-center justify-between">
          <span className="text-ink-500 dark:text-ink-400">{bi(locale, "Budget held in escrow", "بودجه در امانت")}</span>
          <span className="font-extrabold text-ink-950 dark:text-white">{budget.toLocaleString("en-US")} pts</span>
        </div>
        <div className="mt-1.5 flex items-center justify-between">
          <span className="text-ink-500 dark:text-ink-400">{bi(locale, "Your balance after publishing", "موجودی شما پس از انتشار")}</span>
          <span className={(balance - budget) < 0 ? "font-bold text-rose-600" : "font-bold text-jade-700 dark:text-jade-300"}>{(balance - budget).toLocaleString("en-US")} pts</span>
        </div>
      </div>
      {balance < budget && <Alert tone="error">{bi(locale, "Your balance is too low for this budget.", "موجودی شما برای این بودجه کافی نیست.")}</Alert>}
      <Button type="submit" size="lg" disabled={pending || balance < budget}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
        {bi(locale, "Publish campaign with escrow", "انتشار کمپین با پرداخت امانی")}
      </Button>
    </form>
  );
}

export function CampaignApplyForm({ locale, campaignId, canApply }: { locale: Locale; campaignId: string; canApply: boolean }) {
  const router = useRouter();
  const { push } = useToast();
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!canApply) return null;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await apiFetch(`/api/campaigns/${campaignId}/actions`, {
        method: "POST",
        body: JSON.stringify({ action: "apply", message }),
      });
      push(bi(locale, "Application sent.", "درخواست ارسال شد."), "success");
      setMessage("");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : bi(locale, "Request failed.", "درخواست ناموفق بود."));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      {error && <Alert tone="error">{error}</Alert>}
      <Field label={bi(locale, "Your proposal", "پیشنهاد شما")} htmlFor="application" hint={bi(locale, "At least 20 characters.", "حداقل ۲۰ کاراکتر.")}>
        <Textarea id="application" required minLength={20} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={bi(locale, "How will you deliver this campaign? Include relevant work.", "چگونه این کمپین را تحویل می‌دهید؟ نمونه‌کار مرتبط را ذکر کنید.")} />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {bi(locale, "Apply to campaign", "درخواست شرکت در کمپین")}
      </Button>
    </form>
  );
}

export function CampaignUpdateForm({ locale, campaignId }: { locale: Locale; campaignId: string }) {
  const router = useRouter();
  const { push } = useToast();
  const [note, setNote] = useState("");
  const [progress, setProgress] = useState("50");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await apiFetch(`/api/campaigns/${campaignId}/actions`, {
        method: "POST",
        body: JSON.stringify({ action: "update", note, progress: Number(progress) }),
      });
      push(bi(locale, "Progress update posted.", "به‌روزرسانی پیشرفت ثبت شد."), "success");
      setNote("");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : bi(locale, "Request failed.", "درخواست ناموفق بود."));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      {error && <Alert tone="error">{error}</Alert>}
      <Field label={bi(locale, "Progress note", "یادداشت پیشرفت")} htmlFor="note">
        <Textarea id="note" required minLength={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} className="min-h-20" />
      </Field>
      <Field label={bi(locale, "Progress", "درصد پیشرفت")} htmlFor="progress">
        <Input id="progress" type="range" min={0} max={100} step={5} value={progress} onChange={(e) => setProgress(e.target.value)} className="h-11 cursor-pointer p-0" />
      </Field>
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {bi(locale, `Post ${progress}% update`, `ثبت پیشرفت ${progress}٪`)}
      </Button>
    </form>
  );
}
