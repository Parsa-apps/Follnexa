import type { NextRequest } from "next/server";
import { getDb } from "@/server/db";
import { handleApi, ok } from "@/server/http";
import { requireUser } from "@/server/auth";
import { listNotifications, markAllNotificationsRead } from "@/server/services/account";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser();
    return ok({ notifications: listNotifications(getDb(), user.id) });
  })(request);
}

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser();
    return ok(markAllNotificationsRead(getDb(), user.id));
  })(request);
}
