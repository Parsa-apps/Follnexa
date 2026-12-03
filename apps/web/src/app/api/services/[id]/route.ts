import type { NextRequest } from "next/server";
import { serviceSchema } from "@follnexa/core";
import { z } from "zod";
import { getDb } from "@/server/db";
import { ApiError, handleApi, ok, parseBody } from "@/server/http";
import { getSessionUser, requireUser } from "@/server/auth";
import { getService, updateService } from "@/server/services/marketplace";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleApi(async () => {
    const result = getService(getDb(), id);
    if (!result) throw new ApiError(404, "service_not_found", "Service not found.");
    return ok(result);
  })(request);
}

const patchSchema = serviceSchema.partial().extend({
  status: z.enum(["draft", "active", "paused", "removed"]).optional(),
});

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleApi(async () => {
    const user = await requireUser();
    const body = await parseBody(request, patchSchema);
    return ok(updateService(getDb(), id, user, body));
  })(request);
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleApi(async () => {
    const user = await requireUser();
    return ok(updateService(getDb(), id, user, { status: "removed" }));
  })(request);
}
