import type { NextRequest } from "next/server";
import { getDb } from "@/server/db";
import { clientIp, handleApi, ok, parseBody } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { getSettings, updateSettings } from "@/server/services/admin";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.record(z.string().max(60), z.string().max(500));

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdmin();
    return ok({ settings: getSettings(getDb()) });
  })(request);
}

export async function PATCH(request: NextRequest) {
  return handleApi(async () => {
    const admin = await requireAdmin();
    const body = await parseBody(request, schema);
    return ok({ settings: updateSettings(getDb(), admin.id, body, clientIp(request)) });
  })(request);
}
