import type { NextRequest } from "next/server";
import { generateContentIdeas, ideasSchema } from "@follnexa/core";
import { getDb } from "@/server/db";
import { clientIp, handleApi, ok, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth";
import { consumeRateLimit } from "@/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser();
    const db = getDb();
    consumeRateLimit(db, "ideas:user", user.id, 40, 3600);
    const body = await parseBody(request, ideasSchema);
    consumeRateLimit(db, "ideas:ip", clientIp(request), 80, 3600);
    return ok({ ideas: generateContentIdeas(body), generatedAt: new Date().toISOString() });
  })(request);
}
