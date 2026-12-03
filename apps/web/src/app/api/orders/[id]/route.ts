import type { NextRequest } from "next/server";
import { getDb } from "@/server/db";
import { ApiError, handleApi, ok } from "@/server/http";
import { requireUser } from "@/server/auth";
import { getOrder } from "@/server/services/marketplace";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleApi(async () => {
    const user = await requireUser();
    const result = getOrder(getDb(), id, user);
    if (!result) throw new ApiError(404, "order_not_found", "Order not found.");
    return ok(result);
  })(request);
}
