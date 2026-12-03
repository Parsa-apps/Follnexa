import type { NextRequest } from "next/server";
import { z } from "zod";
import { getDb } from "@/server/db";
import { clientIp, handleApi, ok, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth";
import { changePassword } from "@/server/services/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: z.string().min(8).max(72).regex(/[A-Za-z]/).regex(/[0-9]/),
});

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser();
    const body = await parseBody(request, schema);
    await changePassword(getDb(), user.id, body, { ip: clientIp(request) });
    return ok({ changed: true });
  })(request);
}
