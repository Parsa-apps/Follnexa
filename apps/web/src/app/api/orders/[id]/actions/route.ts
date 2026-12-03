import type { NextRequest } from "next/server";
import { reviewSchema } from "@follnexa/core";
import { z } from "zod";
import { getDb } from "@/server/db";
import { handleApi, ok, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth";
import { actOnOrder, reviewOrder } from "@/server/services/marketplace";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.enum(["accept", "deliver", "complete", "cancel", "dispute", "refund", "release"]),
    note: z.string().trim().max(500).optional(),
  }),
  z.object({ action: z.literal("review"), rating: z.number().int().min(1).max(5), comment: z.string().trim().min(3).max(1000) }),
]);

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handleApi(async () => {
    const user = await requireUser();
    const body = await parseBody(request, actionSchema);
    if (body.action === "review") {
      const review = reviewSchema.parse({ rating: body.rating, comment: body.comment });
      return ok(reviewOrder(getDb(), id, user.id, review));
    }
    return ok(actOnOrder(getDb(), id, user, body.action, body.note));
  })(request);
}
