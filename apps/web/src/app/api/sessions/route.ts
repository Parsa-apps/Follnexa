import type { NextRequest } from "next/server";
import { getDb } from "@/server/db";
import { handleApi, ok } from "@/server/http";
import { listSessions, requireUser, revokeAllOtherSessions } from "@/server/auth";
import { audit } from "@/server/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser();
    // Android Gson expects camelCase keys, while listSessions returns raw snake_case rows.
    const sessions = listSessions(getDb(), user.id).map((session) => ({
      id: session.id,
      ip: session.ip,
      userAgent: session.user_agent,
      createdAt: session.created_at,
      lastSeenAt: session.last_seen_at,
      expiresAt: session.expires_at,
    }));
    return ok({ sessions, currentSessionId: user.sessionId });
  })(request);
}

export async function DELETE(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser();
    const count = revokeAllOtherSessions(getDb(), user.id, user.sessionId);
    audit(getDb(), {
      actorId: user.id,
      action: "auth.sessions.revoked_all",
      entity: "session",
      entityId: null,
      metadata: { count },
    });
    return ok({ revoked: count });
  })(request);
}
