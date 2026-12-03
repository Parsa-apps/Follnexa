import { ShieldCheck } from "lucide-react";
import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { requirePageAdmin } from "@/lib/page-auth";
import { adminCampaigns, moderateCampaign } from "@/server/services/admin";
import { getLocale } from "@/i18n/server";
import { bi, statusName } from "@/lib/i18n";
import { formatDate, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Card, EmptyState, Field, Input, StatusBadge, Textarea, buttonStyles } from "@/components/ui";
import { moderateCampaign as moderateCampaignAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Administration" };

type Search = { status?: string };

const STATUSES = ["draft", "open", "in_progress", "completed", "cancelled", "removed"] as const;

export default async function AdminCampaignsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [locale, user, params] = await Promise.all([getLocale(), requirePageAdmin("/admin/campaigns"), searchParams]);
  const l = locale as Locale;
  const status = (STATUSES as readonly string[]).includes(params.status ?? "") ? params.status : undefined;
  const campaigns = adminCampaigns(getDb()).filter((campaign) => !status || campaign.status === status);

  return (
    <>
      <PageHeader
        locale={l}
        kicker={bi(l, "Marketplace", "بازار")}
        title={bi(l, "Campaign moderation", "مدیریت کمپین‌ها")}
        description={bi(
          l,
          "Review brand campaigns, cancel unsafe collaborations and remove listings that no longer fit the platform rules.",
          "بررسی کمپین‌های برند، لغو همکاری‌های ناایمن و حذف کمپین‌هایی که از قواعد پلتفرم خارج شدند.",
        )}
        actions={<Badge tone="violet">{campaigns.length} {bi(l, "campaigns", "کمپین")}</Badge>}
      />

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-start text-sm">
            <thead className="bg-ink-950/[0.03] text-xs uppercase tracking-wide text-ink-500 dark:bg-white/[0.03] dark:text-ink-400">
              <tr>
                <th className="px-5 py-3 font-bold">{bi(l, "Campaign", "کمپین")}</th>
                <th className="px-5 py-3 font-bold">{bi(l, "Brand", "برند")}</th>
                <th className="px-5 py-3 font-bold">{bi(l, "Status", "وضعیت")}</th>
                <th className="px-5 py-3 font-bold">{bi(l, "Budget", "بودجه")}</th>
                <th className="px-5 py-3 font-bold">{bi(l, "Created", "ایجاد")}</th>
                <th className="px-5 py-3 font-bold text-end">{bi(l, "Actions", "اقدامات")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-950/[0.05] dark:divide-white/[0.06]">
              {campaigns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-ink-500 dark:text-ink-400">
                    <EmptyState icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />} title={bi(l, "No campaigns found", "کمپینی یافت نشد")} />
                  </td>
                </tr>
              ) : (
                campaigns.map((campaign) => (
                  <tr key={campaign.id} className="text-ink-800 dark:text-ink-200">
                    <td className="max-w-[260px] px-5 py-3 font-bold text-ink-900 dark:text-white">{campaign.title}</td>
                    <td className="px-5 py-3 text-[0.78rem] text-ink-500 dark:text-ink-400">{campaign.brandName}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={campaign.status} label={statusName(l, campaign.status)} />
                    </td>
                    <td className="px-5 py-3 font-extrabold">{formatNumber(campaign.budgetPoints, l)}</td>
                    <td className="px-5 py-3 text-[0.78rem] text-ink-500 dark:text-ink-400">{formatDate(campaign.createdAt, l)}</td>
                    <td className="px-5 py-3 text-end">
                      <form action={moderateCampaignAction}>
                        <input type="hidden" name="campaignId" value={campaign.id} />
                        <input type="hidden" name="action" value="cancel" />
                        <Textarea name="reason" placeholder={bi(l, "Reason", "دلیل")} className="mb-2 min-h-16" />
                        <Button variant="danger" size="sm" type="submit">
                          {bi(l, "Cancel campaign", "لغو کمپین")}
                        </Button>
                      </form>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
