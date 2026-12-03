import type { NextRequest } from "next/server";
import { notificationPreferencesSchema } from "@follnexa/core";
import { getDb } from "@/server/db";
import { handleApi, ok, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth";
import { getNotificationPreferences, updateNotificationPreferences } from "@/server/services/account";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser();
    return ok(getNotificationPreferences(getDb(), user.id));
  })(request);
}

export async function PATCH(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser();
    const body = await parseBody(request, notificationPreferencesSchema);
    return ok(updateNotificationPreferences(getDb(), user.id, body));
  })(request);
}
