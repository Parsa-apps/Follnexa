import type { NextRequest } from "next/server";
import { getDb } from "@/server/db";
import { ApiError, handleApi, ok } from "@/server/http";
import { getSessionUser } from "@/server/auth";
import { getCampaign } from "@/server/services/campaigns";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleApi(async () => {
    const user = await getSessionUser();
    const result = getCampaign(getDb(), id, user ?? undefined);
    if (!result) throw new ApiError(404, "campaign_not_found", "Campaign not found.");
    return ok(result);
  })(request);
}
