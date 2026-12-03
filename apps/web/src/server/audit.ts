import type { DatabaseSync } from "node:sqlite";
import { newId, nowIso } from "./util";

export function audit(
  db: DatabaseSync,
  input: {
    actorId?: string | null;
    action: string;
    entity: string;
    entityId?: string | null;
    metadata?: Record<string, unknown>;
    ip?: string | null;
  },
): void {
  db.prepare(
    `INSERT INTO audit_logs (id, actor_id, action, entity, entity_id, metadata, ip, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    newId(),
    input.actorId ?? null,
    input.action,
    input.entity,
    input.entityId ?? null,
    input.metadata ? JSON.stringify(input.metadata) : null,
    input.ip ?? null,
    nowIso(),
  );
}

export function securityEvent(
  db: DatabaseSync,
  input: {
    userId?: string | null;
    type: string;
    severity: "low" | "medium" | "high" | "critical";
    ip?: string | null;
    userAgent?: string | null;
    metadata?: Record<string, unknown>;
  },
): void {
  db.prepare(
    `INSERT INTO security_events (id, user_id, type, severity, ip, user_agent, metadata, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    newId(),
    input.userId ?? null,
    input.type,
    input.severity,
    input.ip ?? null,
    input.userAgent ?? null,
    input.metadata ? JSON.stringify(input.metadata) : null,
    nowIso(),
  );
}
