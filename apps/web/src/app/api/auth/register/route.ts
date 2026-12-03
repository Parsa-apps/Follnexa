import type { NextRequest } from "next/server";
import { registerSchema } from "@follnexa/core";
import { getDb } from "@/server/db";
import { clientIp, handleApi, ok, parseBody } from "@/server/http";
import { consumeRateLimit } from "@/server/rate-limit";
import { setSessionCookie } from "@/server/auth";
import { registerUser } from "@/server/services/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const db = getDb();
    const ip = clientIp(request);
    consumeRateLimit(db, "register:ip", ip, 5, 3600);
    const body = await parseBody(request, registerSchema);
    const result = await registerUser(db, body, { ip, userAgent: request.headers.get("user-agent") ?? undefined });
    await setSessionCookie(result.token);
    const android = request.headers.get("x-follnexa-client") === "android";
    return ok({
      user: result.user,
      verification: result.verification,
      ...(android ? { token: result.token } : {}),
    });
  })(request);
}
