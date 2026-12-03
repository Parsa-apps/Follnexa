import type { NextRequest } from "next/server";
import { orderActionSchema, orderSchema } from "@follnexa/core";
import { z } from "zod";
import { getDb } from "@/server/db";
import { handleApi, ok, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth";
import { actOnOrder, listOrders, placeOrder } from "@/server/services/marketplace";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({ scope: z.enum(["buying", "selling", "all"]).default("all") });

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser();
    const { scope } = querySchema.parse(Object.fromEntries(new URL(request.url).searchParams.entries()));
    return ok({ orders: listOrders(getDb(), user.id, user.role, scope) });
  })(request);
}

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser();
    const body = await parseBody(request, orderSchema);
    return ok(placeOrder(getDb(), user.id, user.name, body), { status: 201 });
  })(request);
}
