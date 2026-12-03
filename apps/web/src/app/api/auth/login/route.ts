import type { NextRequest } from "next/server";
import { loginSchema } from "@follnexa/core";
import { getDb } from "@/server/db";
import { clientIp, handleApi, ok, parseBody } from "@/server/http";
import { consumeRateLimit } from "@/server/rate-limit";
import { setSessionCookie } from "@/server/auth";
import { loginUser } from "@/server/services/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const db = getDb();
    const ip = clientIp(request);
    consumeRateLimit(db, "login:ip", ip, 20, 900);
    const body = await parseBody(request, loginSchema);
    consumeRateLimit(db, "login:email", body.email, 8, 900);
    const result = await loginUser(db, body, { ip, userAgent: request.headers.get("user-agent") ?? undefined });
    await setSessionCookie(result.token);
    const android = request.headers.get("x-follnexa-client") === "android";
    return ok({ user: result.user, ...(android ? { token: result.token } : {}) });
  })(request);
}
