"use server";

import { getDb } from "@/server/db";
import { requirePageAdmin } from "@/lib/page-auth";
import * as adminService from "@/server/services/admin";

export async function suspendUser(formData: FormData) {
  const admin = await requirePageAdmin("/admin/users");
  const targetId = String(formData.get("userId") ?? "");
  const suspend = String(formData.get("action") ?? "suspend") === "suspend";
  const ip = "127.0.0.1";
  await adminService.updateUser(getDb(), targetId, admin.id, { status: suspend ? "suspended" : "active" }, ip);
}

export async function restoreUser(formData: FormData) {
  const admin = await requirePageAdmin("/admin/users");
  const targetId = String(formData.get("userId") ?? "");
  const ip = "127.0.0.1";
  await adminService.updateUser(getDb(), targetId, admin.id, { status: "active" }, ip);
}

export async function adjustUserPoints(formData: FormData) {
  const admin = await requirePageAdmin("/admin/users");
  const userId = String(formData.get("userId") ?? "");
  const amount = Number(String(formData.get("amount") ?? "0"));
  const reason = String(formData.get("reason") ?? "Admin adjustment");
  await adminService.adjustPoints(getDb(), admin.id, { userId, amount, reason }, "127.0.0.1");
}

export async function resolveDispute(formData: FormData) {
  const admin = await requirePageAdmin("/admin/orders");
  const disputeId = String(formData.get("disputeId") ?? "");
  const resolution = String(formData.get("resolution") ?? "refund") === "release" ? "release" : "refund";
  const note = String(formData.get("note") ?? "");
  await adminService.resolveDispute(getDb(), disputeId, admin, resolution, note, "127.0.0.1");
}

export async function moderateService(formData: FormData) {
  const admin = await requirePageAdmin("/admin/services");
  const serviceId = String(formData.get("serviceId") ?? "");
  const status = String(formData.get("status") ?? "paused") as "active" | "paused" | "removed";
  await adminService.moderateService(getDb(), serviceId, admin.id, status, "127.0.0.1");
}

export async function moderateReferral(formData: FormData) {
  const admin = await requirePageAdmin("/admin/referrals");
  const referralId = String(formData.get("referralId") ?? "");
  const action = String(formData.get("action") ?? "void") === "approve" ? "approve" : "void";
  await adminService.moderateReferral(getDb(), referralId, admin.id, action, "127.0.0.1");
}

export async function moderateCampaign(formData: FormData) {
  const admin = await requirePageAdmin("/admin/campaigns");
  const campaignId = String(formData.get("campaignId") ?? "");
  const action = String(formData.get("action") ?? "cancel") === "remove" ? "remove" : "cancel";
  const reason = String(formData.get("reason") ?? "");
  await adminService.moderateCampaign(getDb(), campaignId, admin, action, "127.0.0.1", reason);
}

export async function updateAdminSettings(formData: FormData) {
  const admin = await requirePageAdmin("/admin/settings");
  const input: Record<string, string> = {};
  for (const key of ["platform_name", "support_email", "registration_open", "maintenance_mode", "announcement_en", "announcement_fa"]) {
    const value = String(formData.get(key) ?? "");
    if (value) input[key] = value;
  }
  await adminService.updateSettings(getDb(), admin.id, input, "127.0.0.1");
}
