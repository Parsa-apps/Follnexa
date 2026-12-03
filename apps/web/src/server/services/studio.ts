import type { DatabaseSync } from "node:sqlite";
import type { ContentInput, ContentStatus } from "@follnexa/core";
import { ApiError } from "../http";
import { audit } from "../audit";
import { newId, nowIso } from "../util";

interface ContentRow {
  id: string;
  user_id: string;
  title: string;
  body: string;
  hashtags: string;
  status: ContentStatus;
  scheduled_for: string | null;
  created_at: string;
  updated_at: string;
}

function mapContent(row: ContentRow) {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    body: row.body,
    hashtags: row.hashtags,
    status: row.status,
    scheduledFor: row.scheduled_for,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listContent(db: DatabaseSync, userId: string, status?: ContentStatus) {
  const rows = status
    ? (db.prepare("SELECT * FROM content_items WHERE user_id = ? AND status = ? ORDER BY COALESCE(scheduled_for, created_at) ASC").all(userId, status) as unknown as ContentRow[])
    : (db.prepare("SELECT * FROM content_items WHERE user_id = ? ORDER BY COALESCE(scheduled_for, created_at) ASC").all(userId) as unknown as ContentRow[]);
  return rows.map(mapContent);
}

export function createContent(db: DatabaseSync, userId: string, input: ContentInput) {
  if (input.status === "scheduled" && !input.scheduledFor) {
    throw new ApiError(422, "schedule_required", "Choose a date before scheduling this draft.");
  }
  const id = newId();
  const timestamp = nowIso();
  db.prepare(
    `INSERT INTO content_items (id, user_id, title, body, hashtags, status, scheduled_for, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    userId,
    input.title,
    input.body,
    input.hashtags,
    input.status,
    input.scheduledFor || null,
    timestamp,
    timestamp,
  );
  audit(db, { actorId: userId, action: "content.created", entity: "content_item", entityId: id, metadata: { status: input.status } });
  return listContent(db, userId).find((item) => item.id === id)!;
}

export function updateContent(db: DatabaseSync, userId: string, contentId: string, input: Partial<ContentInput>) {
  const current = db.prepare("SELECT * FROM content_items WHERE id = ? AND user_id = ?").get(contentId, userId) as
    | ContentRow
    | undefined;
  if (!current) throw new ApiError(404, "content_not_found", "Draft not found.");
  const nextStatus = input.status ?? current.status;
  const scheduledFor = input.scheduledFor === undefined ? current.scheduled_for : input.scheduledFor || null;
  if (nextStatus === "scheduled" && !scheduledFor) {
    throw new ApiError(422, "schedule_required", "Choose a date before scheduling this draft.");
  }
  db.prepare(
    `UPDATE content_items SET title = ?, body = ?, hashtags = ?, status = ?, scheduled_for = ?, updated_at = ? WHERE id = ?`,
  ).run(
    input.title ?? current.title,
    input.body ?? current.body,
    input.hashtags ?? current.hashtags,
    nextStatus,
    scheduledFor,
    nowIso(),
    contentId,
  );
  audit(db, { actorId: userId, action: "content.updated", entity: "content_item", entityId: contentId });
  return listContent(db, userId).find((item) => item.id === contentId)!;
}

export function archiveContent(db: DatabaseSync, userId: string, contentId: string) {
  const row = db.prepare("SELECT id FROM content_items WHERE id = ? AND user_id = ?").get(contentId, userId);
  if (!row) throw new ApiError(404, "content_not_found", "Draft not found.");
  db.prepare("UPDATE content_items SET status = 'archived', updated_at = ? WHERE id = ?").run(nowIso(), contentId);
  audit(db, { actorId: userId, action: "content.archived", entity: "content_item", entityId: contentId });
  return { archived: true };
}

export function studioSummary(db: DatabaseSync, userId: string) {
  const row = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM content_items WHERE user_id = ? AND status = 'draft') AS drafts,
        (SELECT COUNT(*) FROM content_items WHERE user_id = ? AND status = 'scheduled') AS scheduled,
        (SELECT COUNT(*) FROM content_items WHERE user_id = ? AND status = 'published') AS published,
        (SELECT COUNT(*) FROM content_items WHERE user_id = ? AND status = 'scheduled' AND scheduled_for >= ?) AS upcoming`,
    )
    .get(userId, userId, userId, userId, nowIso()) as {
    drafts: number;
    scheduled: number;
    published: number;
    upcoming: number;
  };
  return row;
}
