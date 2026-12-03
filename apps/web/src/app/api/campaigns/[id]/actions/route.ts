import type { NextRequest } from "next/server";
import { z } from "zod";
import { getDb } from "@/server/db";
import { clientIp, handleApi, ok, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth";
import {
  addCampaignUpdate,
  applyToCampaign,
  cancelCampaign,
  completeCampaign,
  decideApplication,
  withdrawApplication,
} from "@/server/services/campaigns";
import { audit } from "@/server/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("apply"), message: z.string().trim().min(20).max(1000) }),
  z.object({ action: z.literal("withdraw") }),
  z.object({
    action: z.literal("decide"),
    applicationId: z.string().uuid(),
    decision: z.enum(["accepted", "rejected"]),
  }),
  z.object({ action: z.literal("update"), note: z.string().trim().min(3).max(1000), progress: z.number().int().min(0).max(100) }),
  z.object({ action: z.literal("complete") }),
  z.object({ action: z.literal("cancel"), reason: z.string().trim().max(500).optional() }),
]);

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleApi(async () => {
    const user = await requireUser();
    const db = getDb();
    const body = await parseBody(request, actionSchema);
    switch (body.action) {
      case "apply":
        return ok(applyToCampaign(db, id, user.id, body.message));
      case "withdraw":
        return ok(withdrawApplication(db, id, user.id));
      case "decide":
        return ok(decideApplication(db, id, body.applicationId, user, body.decision));
      case "update":
        return ok(addCampaignUpdate(db, id, user, { note: body.note, progress: body.progress }));
      case "complete":
        return ok(completeCampaign(db, id, user));
      case "cancel": {
        const result = cancelCampaign(db, id, user, body.reason);
        return ok(result);
      }
      default:
        return ok({ noop: true });
    }
  })(request);
}
