import type { NextRequest } from "next/server";
import { paginationSchema, serviceSchema } from "@follnexa/core";
import { getDb } from "@/server/db";
import { handleApi, ok, parseBody } from "@/server/http";
import { getSessionUser, requireUser } from "@/server/auth";
import { categoryCounts, createService, listServices } from "@/server/services/marketplace";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const db = getDb();
    const url = new URL(request.url);
    const query = paginationSchema.parse(Object.fromEntries(url.searchParams.entries()));
    return ok({
      ...listServices(db, query),
      categories: categoryCounts(db),
    });
  })(request);
}

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser();
    const body = await parseBody(request, serviceSchema);
    const result = createService(getDb(), user.id, body, user.role);
    return ok(result, { status: 201 });
  })(request);
}
