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
    return ok({ sessions: listSessions(getDb(), user.id), currentSessionId: user.sessionId });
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
