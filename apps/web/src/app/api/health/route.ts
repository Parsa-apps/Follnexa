import { getDb } from "@/server/db";
import { ok } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    const users = db.prepare("SELECT COUNT(*) AS count FROM users").get() as { count: number };
    const migrations = db.prepare("SELECT COUNT(*) AS count FROM schema_migrations").get() as { count: number };
    return ok({
      status: "ok",
      database: "ok",
      users: users.count,
      migrations: migrations.count,
      time: new Date().toISOString(),
    });
  } catch {
    return Response.json({ ok: false, status: "degraded" }, { status: 503 });
  }
}
