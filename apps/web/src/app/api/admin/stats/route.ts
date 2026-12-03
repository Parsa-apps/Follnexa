import type { NextRequest } from "next/server";
import { getDb } from "@/server/db";
import { handleApi, ok } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { adminStats, chartData } from "@/server/services/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdmin();
    const db = getDb();
    return ok({ stats: adminStats(db), chart: chartData(db) });
  })(request);
}
