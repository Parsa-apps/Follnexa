import type { NextRequest } from "next/server";
import { z } from "zod";
import { getDb } from "@/server/db";
import { clientIp, handleApi, ok, parseBody } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { moderateService } from "@/server/services/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({ status: z.enum(["draft", "active", "paused", "removed"]) });

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleApi(async () => {
    const admin = await requireAdmin();
    const body = await parseBody(request, schema);
    return ok(moderateService(getDb(), id, admin.id, body.status, clientIp(request)));
  })(request);
}
