import type { NextRequest } from "next/server";
import { contentSchema } from "@follnexa/core";
import { getDb } from "@/server/db";
import { handleApi, ok, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth";
import { archiveContent, updateContent } from "@/server/services/studio";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleApi(async () => {
    const user = await requireUser();
    const body = await parseBody(request, contentSchema.partial());
    return ok(updateContent(getDb(), user.id, id, body));
  })(request);
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleApi(async () => {
    const user = await requireUser();
    return ok(archiveContent(getDb(), user.id, id));
  })(request);
}
