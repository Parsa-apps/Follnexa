import type { NextRequest } from "next/server";
import { z } from "zod";
import { getDb } from "@/server/db";
import { clientIp, handleApi, ok, parseBody } from "@/server/http";
import { consumeRateLimit } from "@/server/rate-limit";
import { verifyEmail } from "@/server/services/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({ token: z.string().min(20).max(200) });

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const db = getDb();
    const ip = clientIp(request);
    consumeRateLimit(db, "verify:ip", ip, 20, 3600);
    const body = await parseBody(request, schema);
    return ok(await verifyEmail(db, body.token, { ip }));
  })(request);
}
