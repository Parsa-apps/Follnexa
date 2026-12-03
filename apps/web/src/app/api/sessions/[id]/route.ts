import type { NextRequest } from "next/server";
import { getDb } from "@/server/db";
import { ApiError, handleApi, ok } from "@/server/http";
import { requireUser, revokeSession } from "@/server/auth";
import { audit } from "@/server/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleApi(async () => {
    const user = await requireUser();
    if (id === user.sessionId) throw new ApiError(400, "current_session", "Use sign out to end the current session.");
    const okRevoked = revokeSession(getDb(), user.id, id);
    if (!okRevoked) throw new ApiError(404, "session_not_found", "Session not found.");
    audit(getDb(), { actorId: user.id, action: "auth.session.revoked", entity: "session", entityId: id });
    return ok({ revoked: true });
  })(request);
}
