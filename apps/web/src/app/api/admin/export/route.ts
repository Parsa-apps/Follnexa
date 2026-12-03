import type { NextRequest } from "next/server";
import { getDb } from "@/server/db";
import { requireAdmin } from "@/server/auth";
import { fail } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return fail(403, "admin_required", "Administrator access is required.");
  }
  const type = new URL(request.url).searchParams.get("type") ?? "users";
  const db = getDb();
  let rows: Record<string, unknown>[] = [];
  let headers: string[] = [];
  if (type === "users") {
    rows = db
      .prepare("SELECT id, name, email, role, status, points_balance, created_at FROM users ORDER BY created_at DESC")
      .all() as Record<string, unknown>[];
    headers = ["id", "name", "email", "role", "status", "points_balance", "created_at"];
  } else if (type === "transactions") {
    rows = db
      .prepare(
        "SELECT t.id, u.email, t.amount, t.type, t.description, t.balance_after, t.created_at FROM transactions t JOIN users u ON u.id = t.user_id ORDER BY t.created_at DESC",
      )
      .all() as Record<string, unknown>[];
    headers = ["id", "email", "amount", "type", "description", "balance_after", "created_at"];
  } else if (type === "orders") {
    rows = db
      .prepare(
        "SELECT o.id, o.status, o.price_points, o.fee_points, s.title, b.email AS buyer, sel.email AS seller, o.created_at FROM orders o JOIN services s ON s.id = o.service_id JOIN users b ON b.id = o.buyer_id JOIN users sel ON sel.id = o.seller_id ORDER BY o.created_at DESC",
      )
      .all() as Record<string, unknown>[];
    headers = ["id", "status", "price_points", "fee_points", "title", "buyer", "seller", "created_at"];
  } else {
    return fail(422, "invalid_export", "Unknown export type.");
  }
  const csv = [headers.join(","), ...rows.map((row) => headers.map((header) => csvCell(row[header])).join(","))].join("\n");
  return new Response(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="follnexa-${type}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
