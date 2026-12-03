import type { NextRequest } from "next/server";
import { z } from "zod";
import { getDb } from "@/server/db";
import { clientIp, handleApi, ok, parseBody } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { resolveDispute } from "@/server/services/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  resolution: z.enum(["refund", "release"]),
  note: z.string().trim().min(5).max(1000),
});

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleApi(async () => {
    const admin = await requireAdmin();
    const body = await parseBody(request, schema);
    return ok(resolveDispute(getDb(), id, admin, body.resolution, body.note, clientIp(request)));
  })(request);
}
