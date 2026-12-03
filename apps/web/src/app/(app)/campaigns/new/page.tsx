import type { Locale } from "@follnexa/core";
import { requirePageUser } from "@/lib/page-auth";
import { getLocale } from "@/i18n/server";
import { bi } from "@/lib/i18n";
import { PageHeader } from "@/components/page-header";
import { CampaignForm } from "@/components/forms/campaign-forms";
import { Card } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "New campaign" };

export default async function NewCampaignPage() {
  const user = await requirePageUser("/campaigns/new");
  const locale = (await getLocale()) as Locale;
  return (
    <>
      <PageHeader
        locale={locale}
        kicker={bi(locale, "Brand campaign", "کمپین برند")}
        title={bi(locale, "Launch a campaign", "ایجاد کمپین")}
        description={bi(locale, "Publish a clear brief, lock the budget in escrow, and review creator proposals.", "شرح روشن منتشر کنید، بودجه را در امانت بگذارید و پیشنهاد کریتورها را بررسی کنید.")}
      />
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card className="p-6"><CampaignForm locale={locale} balance={user.pointsBalance} /></Card>
        <Card className="h-fit p-5 text-xs leading-6 text-ink-500 dark:text-ink-400">
          <h2 className="mb-2 font-display text-sm font-extrabold text-ink-950 dark:text-white">{bi(locale, "What makes a good campaign", "کمپین خوب چه ویژگی‌ای دارد")}</h2>
          <ul className="list-disc space-y-2 ps-4">
            <li>{bi(locale, "A measurable outcome, not vague awareness.", "نتیجه قابل اندازه‌گیری، نه آگاهی مبهم.")}</li>
            <li>{bi(locale, "A realistic budget that matches the deliverable count.", "بودجه واقعی متناسب با تعداد خروجی‌ها.")}</li>
            <li>{bi(locale, "Clear usage rights and deadlines.", "حق استفاده و مهلت‌های روشن.")}</li>
            <li>{bi(locale, "No requests for fake followers or engagement.", "بدون درخواست فالوور یا تعامل جعلی.")}</li>
          </ul>
        </Card>
      </div>
    </>
  );
}
