import type { NextRequest } from "next/server";
import { contentSchema } from "@follnexa/core";
import { z } from "zod";
import { getDb } from "@/server/db";
import { handleApi, ok, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth";
import { createContent, listContent, studioSummary } from "@/server/services/studio";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  status: z.enum(["draft", "scheduled", "published", "archived"]).optional(),
});

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser();
    const db = getDb();
    const { status } = querySchema.parse(Object.fromEntries(new URL(request.url).searchParams.entries()));
    return ok({ items: listContent(db, user.id, status), summary: studioSummary(db, user.id) });
  })(request);
}

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser();
    const body = await parseBody(request, contentSchema);
    return ok(createContent(getDb(), user.id, body), { status: 201 });
  })(request);
}
