import type { DatabaseSync } from "node:sqlite";
import { newId, nowIso } from "./util";

const preferenceColumn: Record<string, string | null> = {
  order: "orders",
  campaign: "campaigns",
  marketing: "marketing",
  account: "account",
};

export function notify(
  db: DatabaseSync,
  userId: string,
  input: { type: "order" | "campaign" | "account" | "marketing"; title: string; body: string; href?: string },
): void {
  const column = preferenceColumn[input.type];
  if (column) {
    const prefs = db
      .prepare(`SELECT ${column} AS enabled FROM notification_preferences WHERE user_id = ?`)
      .get(userId) as { enabled: number } | undefined;
    if (prefs && prefs.enabled === 0 && input.type !== "account") return;
  }
  db.prepare(
    `INSERT INTO notifications (id, user_id, type, title, body, href, read_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, NULL, ?)`,
  ).run(newId(), userId, input.type, input.title, input.body, input.href ?? null, nowIso());
}

export function unreadNotificationCount(db: DatabaseSync, userId: string): number {
  const row = db.prepare("SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND read_at IS NULL").get(userId) as {
    count: number;
  };
  return row.count;
}
