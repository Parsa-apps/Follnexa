import type { NextRequest } from "next/server";
import { categorySchema, creatorProfileSchema } from "@follnexa/core";
import { z } from "zod";
import { getDb } from "@/server/db";
import { handleApi, ok, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth";
import { listCreators, upsertCreatorProfile } from "@/server/services/creators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: categorySchema.optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const query = querySchema.parse(Object.fromEntries(new URL(request.url).searchParams.entries()));
    return ok(listCreators(getDb(), query));
  })(request);
}

export async function PUT(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser();
    const body = await parseBody(request, creatorProfileSchema);
    return ok(upsertCreatorProfile(getDb(), user.id, body));
  })(request);
}
