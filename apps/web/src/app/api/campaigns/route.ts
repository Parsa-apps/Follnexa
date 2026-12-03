import type { NextRequest } from "next/server";
import { campaignSchema, categorySchema } from "@follnexa/core";
import { z } from "zod";
import { getDb } from "@/server/db";
import { handleApi, ok, parseBody } from "@/server/http";
import { getSessionUser, requireUser } from "@/server/auth";
import { createCampaign, listCampaigns } from "@/server/services/campaigns";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: categorySchema.optional(),
  status: z.enum(["draft", "open", "in_progress", "completed", "cancelled", "removed"]).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const user = await getSessionUser();
    const query = querySchema.parse(Object.fromEntries(new URL(request.url).searchParams.entries()));
    return ok(listCampaigns(getDb(), { ...query, includeAll: user?.role === "admin" }, user?.id));
  })(request);
}

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser();
    const body = await parseBody(request, campaignSchema);
    return ok(createCampaign(getDb(), user.id, body), { status: 201 });
  })(request);
}
