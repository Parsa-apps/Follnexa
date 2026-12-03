"use server";

import { headers } from "next/headers";
import { getDb } from "@/server/db";
import { requirePageAdmin } from "@/lib/page-auth";
import * as adminService from "@/server/services/admin";

async function actionIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip") || "unknown";
}

export async function suspendUser(formData: FormData) {
  const admin = await requirePageAdmin("/admin/users");
  const targetId = String(formData.get("userId") ?? "");
  const suspend = String(formData.get("action") ?? "suspend") === "suspend";
  await adminService.updateUser(getDb(), targetId, admin.id, { status: suspend ? "suspended" : "active" }, await actionIp());
}

export async function restoreUser(formData: FormData) {
  const admin = await requirePageAdmin("/admin/users");
  const targetId = String(formData.get("userId") ?? "");
  await adminService.updateUser(getDb(), targetId, admin.id, { status: "active" }, await actionIp());
}

export async function updateUserRole(formData: FormData) {
  const admin = await requirePageAdmin("/admin/users");
  const targetId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "member");
  if (role !== "member" && role !== "creator" && role !== "admin") return;
  await adminService.updateUser(getDb(), targetId, admin.id, { role }, await actionIp());
}

export async function adjustUserPoints(formData: FormData) {
  const admin = await requirePageAdmin("/admin/users");
  const userId = String(formData.get("userId") ?? "");
  const amount = Number(String(formData.get("amount") ?? "0"));
  const reason = String(formData.get("reason") ?? "Admin adjustment");
  await adminService.adjustPoints(getDb(), admin.id, { userId, amount, reason }, await actionIp());
}

export async function resolveDispute(formData: FormData) {
  const admin = await requirePageAdmin("/admin/orders");
  const disputeId = String(formData.get("disputeId") ?? "");
  const resolution = String(formData.get("resolution") ?? "refund") === "release" ? "release" : "refund";
  const note = String(formData.get("note") ?? "");
  await adminService.resolveDispute(getDb(), disputeId, admin, resolution, note, await actionIp());
}

export async function moderateService(formData: FormData) {
  const admin = await requirePageAdmin("/admin/services");
  const serviceId = String(formData.get("serviceId") ?? "");
  const status = String(formData.get("status") ?? "paused") as "active" | "paused" | "removed";
  await adminService.moderateService(getDb(), serviceId, admin.id, status, await actionIp());
}

export async function moderateReferral(formData: FormData) {
  const admin = await requirePageAdmin("/admin/referrals");
  const referralId = String(formData.get("referralId") ?? "");
  const action = String(formData.get("action") ?? "void") === "approve" ? "approve" : "void";
  await adminService.moderateReferral(getDb(), referralId, admin.id, action, await actionIp());
}

export async function moderateCampaign(formData: FormData) {
  const admin = await requirePageAdmin("/admin/campaigns");
  const campaignId = String(formData.get("campaignId") ?? "");
  const action = String(formData.get("action") ?? "cancel") === "remove" ? "remove" : "cancel";
  const reason = String(formData.get("reason") ?? "");
  await adminService.moderateCampaign(getDb(), campaignId, admin, action, await actionIp(), reason);
}

export async function updateAdminSettings(formData: FormData) {
  const admin = await requirePageAdmin("/admin/settings");
  const input: Record<string, string> = {};
  for (const key of ["platform_name", "support_email", "registration_open", "maintenance_mode", "announcement_en", "announcement_fa"]) {
    const value = String(formData.get(key) ?? "");
    if (value) input[key] = value;
  }
  await adminService.updateSettings(getDb(), admin.id, input, await actionIp());
}
