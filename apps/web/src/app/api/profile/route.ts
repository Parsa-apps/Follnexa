import type { NextRequest } from "next/server";
import { profileSchema } from "@follnexa/core";
import { getDb } from "@/server/db";
import { handleApi, ok, parseBody } from "@/server/http";
import { getSessionUser } from "@/server/auth";
import { updateProfile } from "@/server/services/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const user = await getSessionUser();
    return ok({ profile: user });
  })(request);
}

export async function PATCH(request: NextRequest) {
  return handleApi(async () => {
    const user = await getSessionUser();
    if (!user) {
      const { ApiError } = await import("@/server/http");
      throw new ApiError(401, "auth_required", "Please sign in to continue.");
    }
    const body = await parseBody(request, profileSchema);
    return ok({ profile: updateProfile(getDb(), user.id, body) });
  })(request);
}
