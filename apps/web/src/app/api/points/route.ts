import type { NextRequest } from "next/server";
import { getDb } from "@/server/db";
import { handleApi, ok } from "@/server/http";
import { requireUser } from "@/server/auth";
import { pointHistory } from "@/server/services/account";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser();
    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
    return ok(pointHistory(getDb(), user.id, page));
  })(request);
}
