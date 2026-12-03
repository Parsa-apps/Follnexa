import { notFound } from "next/navigation";
import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { requirePageUser } from "@/lib/page-auth";
import { getService } from "@/server/services/marketplace";
import { getLocale } from "@/i18n/server";
import { bi, categoryName } from "@/lib/i18n";
import { PageHeader } from "@/components/page-header";
import { ServiceForm } from "@/components/forms/market-forms";
import { Card } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function EditServicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser(`/marketplace/${id}/edit`);
  const locale = (await getLocale()) as Locale;
  const result = getService(getDb(), id);
  if (!result) notFound();
  if (result.service.sellerId !== user.id && user.role !== "admin") notFound();
  const service = result.service;

  return (
    <>
      <PageHeader
        locale={locale}
        kicker={categoryName(locale, service.category)}
        title={bi(locale, "Edit service", "ویرایش خدمت")}
        description={bi(locale, "Changes are visible immediately. Keep scope and delivery time accurate.", "تغییرات فوراً اعمال می‌شوند. دامنه و زمان تحویل را واقعی نگه دارید.")}
      />
      <Card className="max-w-3xl p-6">
        <ServiceForm
          locale={locale}
          serviceId={service.id}
          initial={{
            title: service.title,
            titleFa: service.titleFa,
            description: service.description,
            descriptionFa: service.descriptionFa,
            category: service.category,
            pricePoints: service.pricePoints,
            deliveryDays: service.deliveryDays,
            coverColor: service.coverColor,
          }}
        />
      </Card>
    </>
  );
}
