import type { NextRequest } from "next/server";
import { z } from "zod";
import { getDb } from "@/server/db";
import { clientIp, handleApi, ok, parseBody } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { moderateCampaign } from "@/server/services/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  action: z.enum(["cancel", "remove"]),
  reason: z.string().trim().max(500).optional(),
});

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleApi(async () => {
    const admin = await requireAdmin();
    const body = await parseBody(request, schema);
    return ok(moderateCampaign(getDb(), id, admin, body.action, clientIp(request), body.reason));
  })(request);
}
