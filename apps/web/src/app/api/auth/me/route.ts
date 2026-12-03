import type { NextRequest } from "next/server";
import { getDb } from "@/server/db";
import { handleApi, ok } from "@/server/http";
import { getSessionUser, publicUser } from "@/server/auth";
import { unreadNotificationCount } from "@/server/notify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const user = await getSessionUser();
    if (!user) return ok({ user: null });
    const db = getDb();
    return ok({ user: publicUser(user), unreadNotifications: unreadNotificationCount(db, user.id) });
  })(request);
}
