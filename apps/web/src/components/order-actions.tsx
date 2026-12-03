"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Star } from "lucide-react";
import type { Locale, OrderStatus } from "@follnexa/core";
import { ApiClientError, apiFetch } from "@/lib/client-api";
import { bi } from "@/lib/i18n";
import { useToast } from "@/components/providers";
import { Alert, Button, Field, Textarea, buttonStyles } from "@/components/ui";

type Action = "accept" | "deliver" | "complete" | "cancel" | "dispute" | "refund" | "release";

const NOTE_ACTIONS: Action[] = ["deliver", "dispute", "refund", "release"];

export function OrderActions({
  orderId,
  locale,
  relation,
  status,
  hasReview,
}: {
  orderId: string;
  locale: Locale;
  relation: "buyer" | "seller" | "admin";
  status: OrderStatus;
  hasReview: boolean;
}) {
  const router = useRouter();
  const { push } = useToast();
  const [note, setNote] = useState("");
  const [pending, setPending] = useState<Action | "review" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const actions: { action: Action; label: string; variant: "primary" | "secondary" | "danger" }[] = [];
  if (relation === "seller" && status === "pending") actions.push({ action: "accept", label: bi(locale, "Accept order", "پذیرش سفارش"), variant: "primary" });
  if (relation === "seller" && status === "in_progress") actions.push({ action: "deliver", label: bi(locale, "Mark as delivered", "ثبت تحویل"), variant: "primary" });
  if (relation === "buyer" && status === "delivered") actions.push({ action: "complete", label: bi(locale, "Accept & release payment", "تأیید و آزادسازی پرداخت"), variant: "primary" });
  if (relation === "buyer" && status === "pending") actions.push({ action: "cancel", label: bi(locale, "Cancel order", "لغو سفارش"), variant: "danger" });
  if (relation === "buyer" && (status === "in_progress" || status === "delivered")) actions.push({ action: "dispute", label: bi(locale, "Open a dispute", "ثبت اختلاف"), variant: "danger" });
  if (relation === "admin" && status === "disputed") {
    actions.push({ action: "release", label: bi(locale, "Release to seller", "آزادسازی برای فروشنده"), variant: "primary" });
    actions.push({ action: "refund", label: bi(locale, "Refund buyer", "بازپرداخت به خریدار"), variant: "danger" });
  }

  async function run(action: Action) {
    if (NOTE_ACTIONS.includes(action) && action !== "deliver" && note.trim().length < 5) {
      setError(bi(locale, "Add a short note (at least 5 characters) so the decision is auditable.", "یک توضیح کوتاه (حداقل ۵ کاراکتر) بنویسید تا تصمیم قابل حسابرسی باشد."));
      return;
    }
    setPending(action);
    setError(null);
    try {
      await apiFetch(`/api/orders/${orderId}/actions`, {
        method: "POST",
        body: JSON.stringify({ action, note: note.trim() || undefined }),
      });
      push(bi(locale, "Order updated.", "سفارش به‌روزرسانی شد."), "success");
      setNote("");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : bi(locale, "Request failed.", "درخواست ناموفق بود."));
    } finally {
      setPending(null);
    }
  }

  const showsNote = actions.some((item) => NOTE_ACTIONS.includes(item.action));

  return (
    <div className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}
      {showsNote && actions.length > 0 && (
        <Field
          label={bi(locale, "Note (auditable)", "توضیح (قابل حسابرسی)")}
          htmlFor="order-note"
          hint={bi(locale, "Required for disputes, refunds and releases.", "برای اختلاف، بازپرداخت و آزادسازی الزامی است.")}
        >
          <Textarea
            id="order-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={500}
            placeholder={bi(locale, "Explain what was delivered or why this decision is fair.", "توضیح دهید چه چیزی تحویل شده یا چرا این تصمیم منصفانه است.")}
          />
        </Field>
      )}
      {actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {actions.map((item) => (
            <Button key={item.action} type="button" variant={item.variant} size="sm" onClick={() => run(item.action)} disabled={pending !== null}>
              {pending === item.action ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              {item.label}
            </Button>
          ))}
        </div>
      )}
      {relation === "buyer" && status === "completed" && !hasReview && <ReviewForm orderId={orderId} locale={locale} />}
    </div>
  );
}

function ReviewForm({ orderId, locale }: { orderId: string; locale: Locale }) {
  const router = useRouter();
  const { push } = useToast();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await apiFetch(`/api/orders/${orderId}/actions`, {
        method: "POST",
        body: JSON.stringify({ action: "review", rating, comment: comment.trim() }),
      });
      push(bi(locale, "Review published.", "نظر منتشر شد."), "success");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : bi(locale, "Request failed.", "درخواست ناموفق بود."));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-ink-950/[0.06] p-4 dark:border-white/[0.08]">
      <p className="text-sm font-bold text-ink-800 dark:text-ink-100">{bi(locale, "Rate this delivery", "به این تحویل امتیاز دهید")}</p>
      {error && <Alert tone="error">{error}</Alert>}
      <div className="flex items-center gap-1" role="radiogroup" aria-label={bi(locale, "Rating", "امتیاز")}>
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={rating === value}
            aria-label={`${value}`}
            onClick={() => setRating(value)}
            className={buttonStyles({ variant: "ghost", size: "sm", className: "h-8 w-8 !px-0" })}
          >
            <Star className={`h-4 w-4 ${value <= rating ? "fill-sand-400 text-sand-500" : "text-ink-300"}`} aria-hidden="true" />
          </button>
        ))}
      </div>
      <Textarea
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        minLength={3}
        maxLength={1000}
        required
        placeholder={bi(locale, "What went well? Be specific and fair.", "چه چیزی خوب بود؟ دقیق و منصفانه بنویسید.")}
      />
      <Button type="submit" size="sm" disabled={pending || comment.trim().length < 3}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        {bi(locale, "Publish review", "انتشار نظر")}
      </Button>
    </form>
  );
}
