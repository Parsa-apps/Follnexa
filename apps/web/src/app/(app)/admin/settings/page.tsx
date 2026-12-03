import type { Locale } from "@follnexa/core";
import { getDb } from "@/server/db";
import { requirePageAdmin } from "@/lib/page-auth";
import { getSettings, updateSettings } from "@/server/services/admin";
import { getLocale } from "@/i18n/server";
import { bi } from "@/lib/i18n";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Card, Field, Input, Select, Textarea } from "@/components/ui";
import { updateAdminSettings } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Administration" };

type Search = { page?: string };

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [locale, user, params] = await Promise.all([getLocale(), requirePageAdmin("/admin/settings"), searchParams]);
  const l = locale as Locale;
  const settings = getSettings(getDb());

  const booleanValue = (key: string, fallback = "false") => ["true", "false"].includes(settings[key] ?? "") ? settings[key] : fallback;

  return (
    <>
      <PageHeader
        locale={l}
        kicker={bi(l, "System", "سیستم")}
        title={bi(l, "System settings", "تنظیمات سیستم")}
        description={bi(
          l,
          "Runtime-editable platform switches. Sensitive keys are intentionally not exposed here.",
          "کلیدهای قابل تغییر در سطح راه‌اندازی. کلیدهای حساس عمداً در این صفحه نمایش داده نمی‌شوند.",
        )}
        actions={<Badge tone="jade">{Object.keys(settings).length} {bi(l, "settings", "تنظیم")}</Badge>}
      />

      <Card className="max-w-3xl p-6">
        <form action={updateAdminSettings} className="space-y-5">
          <Field label={bi(l, "Platform name", "نام پلتفرم")} htmlFor="platform_name">
            <Input id="platform_name" name="platform_name" defaultValue={settings.platform_name ?? ""} />
          </Field>
          <Field label={bi(l, "Support email", "ایمیل پشتیبانی")} htmlFor="support_email">
            <Input id="support_email" name="support_email" type="email" defaultValue={settings.support_email ?? ""} />
          </Field>
          <Field label={bi(l, "Registration open", "ثبت‌نام باز است")} htmlFor="registration_open">
            <Select id="registration_open" name="registration_open" defaultValue={booleanValue("registration_open")}>
              <option value="true">{bi(l, "Open", "باز")}</option>
              <option value="false">{bi(l, "Closed", "بسته")}</option>
            </Select>
          </Field>
          <Field label={bi(l, "Maintenance mode", "حالت تعمیر")}>
            <Select id="maintenance_mode" name="maintenance_mode" defaultValue={booleanValue("maintenance_mode")}>
              <option value="true">{bi(l, "Enabled", "فعال")}</option>
              <option value="false">{bi(l, "Disabled", "غیرفعال")}</option>
            </Select>
          </Field>
          <Field label={bi(l, "Announcement (English)", "اعلامیه (انگلیسی)")} htmlFor="announcement_en">
            <Textarea id="announcement_en" name="announcement_en" defaultValue={settings.announcement_en ?? ""} />
          </Field>
          <Field label={bi(l, "Announcement (Persian)", "اعلامیه (فارسی)")} htmlFor="announcement_fa">
            <Textarea id="announcement_fa" name="announcement_fa" defaultValue={settings.announcement_fa ?? ""} />
          </Field>
          <Button type="submit">{bi(l, "Save settings", "ذخیره تنظیمات")}</Button>
        </form>
      </Card>
    </>
  );
}
