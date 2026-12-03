import type { NextRequest } from "next/server";
import { getDb } from "@/server/db";
import { ApiError, handleApi, ok } from "@/server/http";
import { getCreator } from "@/server/services/creators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleApi(async () => {
    const result = getCreator(getDb(), id);
    if (!result) throw new ApiError(404, "creator_not_found", "Creator not found.");
    return ok(result);
  })(request);
}
