import type { NextRequest } from "next/server";
import { z } from "zod";
import { getDb } from "@/server/db";
import { handleApi, ok } from "@/server/http";
import { requireAdmin } from "@/server/auth";
import { listUsers } from "@/server/services/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  q: z.string().trim().max(100).optional(),
  role: z.enum(["member", "creator", "admin"]).optional(),
  status: z.enum(["active", "suspended", "deleted"]).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdmin();
    const query = querySchema.parse(Object.fromEntries(new URL(request.url).searchParams.entries()));
    return ok(listUsers(getDb(), query));
  })(request);
}
