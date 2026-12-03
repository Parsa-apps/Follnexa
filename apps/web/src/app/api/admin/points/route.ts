import type { NextRequest } from "next/server";
import { adminAdjustPointsSchema } from "@follnexa/core";
import { getDb } from "@/server/db";
import { clientIp, handleApi, ok, parseBody } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { adjustPoints } from "@/server/services/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const admin = await requireAdmin();
    const body = await parseBody(request, adminAdjustPointsSchema);
    return ok(adjustPoints(getDb(), admin.id, body, clientIp(request)));
  })(request);
}
