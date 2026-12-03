import type { NextRequest } from "next/server";
import { getDb } from "@/server/db";
import { clientIp, handleApi, ok } from "@/server/http";
import { clearSessionCookie, getSessionUser, revokeSession } from "@/server/auth";
import { audit } from "@/server/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const user = await getSessionUser();
    if (user) {
      revokeSession(getDb(), user.id, user.sessionId);
      audit(getDb(), { actorId: user.id, action: "auth.logout", entity: "session", entityId: user.sessionId, ip: clientIp(request) });
    }
    await clearSessionCookie();
    return ok({ loggedOut: true });
  })(request);
}
