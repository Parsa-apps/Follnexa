import type { NextRequest } from "next/server";
import { resetPasswordSchema } from "@follnexa/core";
import { getDb } from "@/server/db";
import { clientIp, handleApi, ok, parseBody } from "@/server/http";
import { consumeRateLimit } from "@/server/rate-limit";
import { resetPassword } from "@/server/services/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const db = getDb();
    const ip = clientIp(request);
    consumeRateLimit(db, "reset:ip", ip, 10, 3600);
    const body = await parseBody(request, resetPasswordSchema);
    return ok(await resetPassword(db, body, { ip }));
  })(request);
}
