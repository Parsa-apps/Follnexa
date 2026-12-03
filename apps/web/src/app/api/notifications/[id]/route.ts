import type { NextRequest } from "next/server";
import { getDb } from "@/server/db";
import { handleApi, ok } from "@/server/http";
import { requireUser } from "@/server/auth";
import { markNotificationRead } from "@/server/services/account";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleApi(async () => {
    const user = await requireUser();
    return ok(markNotificationRead(getDb(), user.id, id));
  })(request);
}
