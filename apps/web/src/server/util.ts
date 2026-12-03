import type { DatabaseSync } from "node:sqlite";

export function nowIso(): string {
  return new Date().toISOString();
}

export function newId(): string {
  return crypto.randomUUID();
}

export interface CountRow {
  count: number;
}

export function scalar<T>(
  db: DatabaseSync,
  sql: string,
  ...params: (string | number | null)[]
): T | undefined {
  const row = db.prepare(sql).get(...params) as Record<string, unknown> | undefined;
  if (!row) return undefined;
  return Object.values(row)[0] as T;
}

export function json<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

const txState = { depth: 0 };

/**
 * Synchronous transactional unit of work. All business mutations run inside this
 * guard so that balances, orders and ledger rows can never partially commit.
 * Callbacks MUST be synchronous; awaiting inside a transaction is a bug.
 */
export function transaction<T>(db: DatabaseSync, fn: () => T): T {
  if (txState.depth > 0) return fn();
  db.exec("BEGIN IMMEDIATE");
  txState.depth += 1;
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  } finally {
    txState.depth -= 1;
  }
}
