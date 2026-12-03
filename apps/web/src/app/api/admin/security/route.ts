import type { NextRequest } from "next/server";
import { getDb } from "@/server/db";
import { handleApi, ok } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { securityEvents } from "@/server/services/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdmin();
    const page = Math.max(1, Number(new URL(request.url).searchParams.get("page")) || 1);
    return ok(securityEvents(getDb(), page));
  })(request);
}
