import type { NextRequest } from "next/server";
import { categorySchema } from "@follnexa/core";
import { z } from "zod";
import { getDb } from "@/server/db";
import { handleApi, ok } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { adminServices } from "@/server/services/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(["draft", "active", "paused", "removed"]).optional(),
  category: categorySchema.optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdmin();
    const query = querySchema.parse(Object.fromEntries(new URL(request.url).searchParams.entries()));
    return ok(adminServices(getDb(), query));
  })(request);
}
