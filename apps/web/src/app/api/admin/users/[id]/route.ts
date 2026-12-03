import type { NextRequest } from "next/server";
import { adminUserUpdateSchema } from "@follnexa/core";
import { getDb } from "@/server/db";
import { ApiError, clientIp, handleApi, ok, parseBody } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { adminUserDetail, updateUser } from "@/server/services/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleApi(async () => {
    await requireAdmin();
    const result = adminUserDetail(getDb(), id);
    if (!result) throw new ApiError(404, "user_not_found", "User not found.");
    return ok(result);
  })(request);
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleApi(async () => {
    const admin = await requireAdmin();
    const body = await parseBody(request, adminUserUpdateSchema);
    return ok(updateUser(getDb(), id, admin.id, body, clientIp(request)));
  })(request);
}
