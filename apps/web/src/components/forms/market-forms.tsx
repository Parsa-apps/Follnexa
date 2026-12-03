"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";
import type { Locale, ServiceCategory } from "@follnexa/core";
import { ApiClientError, apiFetch } from "@/lib/client-api";
import { bi, categoryName } from "@/lib/i18n";
import { useToast } from "@/components/providers";
import { Alert, Button, Field, Input, Select, Textarea } from "@/components/ui";

export function OrderForm({
  locale,
  serviceId,
  pricePoints,
  balance,
  isOwner,
}: {
  locale: Locale;
  serviceId: string;
  pricePoints: number;
  balance: number;
  isOwner: boolean;
}) {
  const router = useRouter();
  const { push } = useToast();
  const [brief, setBrief] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  if (isOwner) {
    return (
      <Alert tone="info">
        {bi(locale, "This is your own service. You cannot order it.", "این خدمت متعلق به شماست و نمی‌توانید آن را سفارش دهید.")}
      </Alert>
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setDetails({});
    try {
      const result = await apiFetch<{ order: { id: string } }>("/api/orders", {
        method: "POST",
        body: JSON.stringify({ serviceId, brief }),
      });
      push(bi(locale, "Order placed. Payment is held in escrow.", "سفارش ثبت شد. پرداخت در امانت نگه داشته می‌شود."), "success");
      router.push(`/orders/${result.order.id}`);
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
    <form onSubmit={submit} className="space-y-4" noValidate>
      {error && <Alert tone="error">{error}</Alert>}
      <Field
        label={bi(locale, "Project brief", "شرح پروژه")}
        htmlFor="brief"
        hint={bi(locale, "At least 20 characters. Be specific about goals, audience and deliverables.", "حداقل ۲۰ کاراکتر. هدف، مخاطب و خروجی مورد انتظار را مشخص کنید.")}
        error={details.brief}
      >
        <Textarea
          id="brief"
          value={brief}
          onChange={(event) => setBrief(event.target.value)}
          minLength={20}
          maxLength={2000}
          required
          placeholder={bi(locale, "What are you building, and what does success look like?", "چه چیزی می‌سازید و موفقیت چه شکلی است؟")}
        />
      </Field>
      <div className="rounded-2xl bg-ink-950/[0.03] p-4 text-xs dark:bg-white/[0.04]">
        <div className="flex items-center justify-between">
          <span className="text-ink-500 dark:text-ink-400">{bi(locale, "Escrow amount", "مبلغ امانی")}</span>
          <span className="font-extrabold text-ink-950 dark:text-white">{pricePoints.toLocaleString("en-US")} pts</span>
        </div>
        <div className="mt-1.5 flex items-center justify-between">
          <span className="text-ink-500 dark:text-ink-400">{bi(locale, "Your balance after ordering", "موجودی شما پس از سفارش")}</span>
          <span className={balance - pricePoints < 0 ? "font-bold text-rose-600" : "font-bold text-jade-700 dark:text-jade-300"}>
            {(balance - pricePoints).toLocaleString("en-US")} pts
          </span>
        </div>
      </div>
      {balance < pricePoints ? (
        <Alert tone="error">
          {bi(locale, "Your balance is too low. Earn points through referrals or sell a service first.", "موجودی شما کافی نیست. با دعوت دوستان یا فروش خدمت امتیاز کسب کنید.")}
        </Alert>
      ) : (
        <p className="flex items-start gap-2 text-[0.7rem] leading-5 text-ink-500 dark:text-ink-400">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-jade-600 dark:text-jade-300" aria-hidden="true" />
          {bi(
            locale,
            "Points leave your balance now and stay in escrow. The seller is paid only after you approve delivery, or an administrator resolves a dispute.",
            "امتیازها اکنون از موجودی شما جدا و در امانت نگه داشته می‌شوند. پرداخت به فروشنده فقط پس از تأیید تحویل یا داوری مدیر آزاد می‌شود.",
          )}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={pending || balance < pricePoints}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {bi(locale, "Place order with escrow", "ثبت سفارش با پرداخت امانی")}
      </Button>
    </form>
  );
}

export function ServiceForm({
  locale,
  initial,
  serviceId,
}: {
  locale: Locale;
  initial?: {
    title: string;
    titleFa: string;
    description: string;
    descriptionFa: string;
    category: ServiceCategory;
    pricePoints: number;
    deliveryDays: number;
    coverColor: string;
  };
  serviceId?: string;
}) {
  const router = useRouter();
  const { push } = useToast();
  const [form, setForm] = useState({
    title: initial?.title ?? "",
    titleFa: initial?.titleFa ?? "",
    description: initial?.description ?? "",
    descriptionFa: initial?.descriptionFa ?? "",
    category: initial?.category ?? ("content-strategy" as ServiceCategory),
    pricePoints: String(initial?.pricePoints ?? 500),
    deliveryDays: String(initial?.deliveryDays ?? 3),
    coverColor: initial?.coverColor ?? "#0FA37F",
  });
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  const categories: ServiceCategory[] = [
    "content-strategy",
    "design",
    "video",
    "copywriting",
    "campaign",
    "analytics",
    "consulting",
    "partnership",
  ];

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setDetails({});
    try {
      const payload = {
        ...form,
        pricePoints: Number(form.pricePoints),
        deliveryDays: Number(form.deliveryDays),
      };
      const result = await apiFetch<{ service: { id: string } }>(
        serviceId ? `/api/services/${serviceId}` : "/api/services",
        { method: serviceId ? "PATCH" : "POST", body: JSON.stringify(payload) },
      );
      push(bi(locale, "Service saved.", "خدمت ذخیره شد."), "success");
      router.push(`/marketplace/${result.service.id}`);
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
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={bi(locale, "Title (English)", "عنوان (انگلیسی)")} htmlFor="title" error={details.title}>
          <Input id="title" dir="ltr" required minLength={4} maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </Field>
        <Field label={bi(locale, "Title (Persian)", "عنوان (فارسی)")} htmlFor="titleFa" error={details.titleFa}>
          <Input id="titleFa" dir="rtl" required minLength={2} maxLength={120} value={form.titleFa} onChange={(e) => setForm({ ...form, titleFa: e.target.value })} />
        </Field>
      </div>
      <Field label={bi(locale, "Description (English)", "توضیحات (انگلیسی)")} htmlFor="description" error={details.description}>
        <Textarea id="description" dir="ltr" required minLength={20} maxLength={3000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </Field>
      <Field label={bi(locale, "Description (Persian)", "توضیحات (فارسی)")} htmlFor="descriptionFa" error={details.descriptionFa}>
        <Textarea id="descriptionFa" dir="rtl" required minLength={10} maxLength={3000} value={form.descriptionFa} onChange={(e) => setForm({ ...form, descriptionFa: e.target.value })} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={bi(locale, "Category", "دسته‌بندی")} htmlFor="category" error={details.category}>
          <Select id="category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ServiceCategory })}>
            {categories.map((category) => (
              <option key={category} value={category}>{categoryName(locale, category)}</option>
            ))}
          </Select>
        </Field>
        <Field label={bi(locale, "Price (points)", "قیمت (امتیاز)")} htmlFor="price" hint={bi(locale, "50–50,000", "۵۰ تا ۵۰٬۰۰۰")} error={details.pricePoints}>
          <Input id="price" type="number" min={50} max={50000} required value={form.pricePoints} onChange={(e) => setForm({ ...form, pricePoints: e.target.value })} />
        </Field>
        <Field label={bi(locale, "Delivery (days)", "تحویل (روز)")} htmlFor="days" error={details.deliveryDays}>
          <Input id="days" type="number" min={1} max={60} required value={form.deliveryDays} onChange={(e) => setForm({ ...form, deliveryDays: e.target.value })} />
        </Field>
      </div>
      <Field label={bi(locale, "Cover colour", "رنگ کاور")} htmlFor="cover" error={details.coverColor}>
        <div className="flex items-center gap-3">
          <input id="cover" type="color" value={form.coverColor} onChange={(e) => setForm({ ...form, coverColor: e.target.value })} className="h-11 w-16 cursor-pointer rounded-xl border border-ink-200 bg-transparent p-1 dark:border-white/10" />
          <Input dir="ltr" value={form.coverColor} onChange={(e) => setForm({ ...form, coverColor: e.target.value })} className="max-w-40" />
        </div>
      </Field>
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {serviceId ? bi(locale, "Save changes", "ذخیره تغییرات") : bi(locale, "Publish service", "انتشار خدمت")}
      </Button>
    </form>
  );
}
