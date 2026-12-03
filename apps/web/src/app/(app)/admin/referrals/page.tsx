import { ShieldCheck } from "lucide-react";
import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { requirePageAdmin } from "@/lib/page-auth";
import { adminReferrals, moderateReferral } from "@/server/services/admin";
import { getLocale } from "@/i18n/server";
import { bi, statusName } from "@/lib/i18n";
import { formatDate, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Card, EmptyState, StatusBadge, Textarea, buttonStyles } from "@/components/ui";
import { moderateReferral as moderateReferralAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Administration" };

type Search = { status?: string };

const STATUSES = ["pending", "flagged", "rewarded", "void"] as const;

export default async function AdminReferralsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [locale, user, params] = await Promise.all([getLocale(), requirePageAdmin("/admin/referrals"), searchParams]);
  const l = locale as Locale;
  const status = (STATUSES as readonly string[]).includes(params.status ?? "") ? params.status : undefined;
  const referrals = adminReferrals(getDb()).filter((referral) => !status || referral.status === status);

  return (
    <>
      <PageHeader
        locale={l}
        kicker={bi(l, "Growth", "رشد")}
        title={bi(l, "Referral moderation", "مدیریت دعوت‌ها")}
        description={bi(
          l,
          "Approve or void referral rewards. Flagged referrals keep their audit trail until a decision is made.",
          "پذیرش یا باطل کردن پاداش دعوت‌ها. دعوت‌های در بررسی تا زمان تصمیم، ردیابی خود را حفظ می‌کنند.",
        )}
        actions={<Badge tone="jade">{referrals.length} {bi(l, "shown", "نمایش داده‌شده")}</Badge>}
      />

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-start text-sm">
            <thead className="bg-ink-950/[0.03] text-xs uppercase tracking-wide text-ink-500 dark:bg-white/[0.03] dark:text-ink-400">
              <tr>
                <th className="px-5 py-3 font-bold">{bi(l, "Referral", "دعوت")}</th>
                <th className="px-5 py-3 font-bold">{bi(l, "Invited", "دعوت‌شده")}</th>
                <th className="px-5 py-3 font-bold">{bi(l, "Referrer", "دعوت‌دهنده")}</th>
                <th className="px-5 py-3 font-bold">{bi(l, "Status", "وضعیت")}</th>
                <th className="px-5 py-3 font-bold">{bi(l, "Reward", "پاداش")}</th>
                <th className="px-5 py-3 font-bold text-end">{bi(l, "Actions", "اقدامات")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-950/[0.05] dark:divide-white/[0.06]">
              {referrals.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-ink-500 dark:text-ink-400">
                    <EmptyState icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />} title={bi(l, "No referrals found", "دعوتی یافت نشد")} />
                  </td>
                </tr>
              ) : (
                referrals.map((referral) => (
                  <tr key={referral.id} className="text-ink-800 dark:text-ink-200">
                    <td className="px-5 py-3 font-semibold">{referral.code}</td>
                    <td className="px-5 py-3 text-[0.78rem] text-ink-500 dark:text-ink-400">
                      {referral.referredName}
                      <br />
                      {referral.referredEmail}
                    </td>
                    <td className="px-5 py-3 text-[0.78rem] text-ink-500 dark:text-ink-400">{referral.referrerName}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={referral.status} label={statusName(l, referral.status)} />
                    </td>
                    <td className="px-5 py-3 font-extrabold">{formatNumber(referral.rewardReferrer, l)}</td>
                    <td className="px-5 py-3 text-end">
                      <form action={moderateReferralAction}>
                        <input type="hidden" name="referralId" value={referral.id} />
                        <input type="hidden" name="action" value="approve" />
                        <Textarea name="reason" placeholder={bi(l, "Note (optional)", "توضیح (اختیاری)")} className="mb-2 min-h-16" />
                        <div className="flex gap-2">
                          <Button variant="primary" size="sm" type="submit">
                            {bi(l, "Approve", "تایید")}
                          </Button>
                          <Button variant="danger" size="sm" type="submit" name="action" value="void">
                            {bi(l, "Void", "ابطال")}
                          </Button>
                        </div>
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
