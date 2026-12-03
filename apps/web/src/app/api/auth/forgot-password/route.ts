import type { NextRequest } from "next/server";
import { forgotPasswordSchema } from "@follnexa/core";
import { getDb } from "@/server/db";
import { clientIp, handleApi, ok, parseBody } from "@/server/http";
import { consumeRateLimit } from "@/server/rate-limit";
import { requestPasswordReset } from "@/server/services/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const db = getDb();
    const ip = clientIp(request);
    consumeRateLimit(db, "forgot:ip", ip, 5, 3600);
    const body = await parseBody(request, forgotPasswordSchema);
    consumeRateLimit(db, "forgot:email", body.email, 3, 3600);
    const result = await requestPasswordReset(db, body.email, { ip });
    return ok({ sent: true, ...(result.developmentLink ? { developmentLink: result.developmentLink } : {}) });
  })(request);
}
