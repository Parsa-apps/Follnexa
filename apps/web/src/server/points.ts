import type { DatabaseSync } from "node:sqlite";
import type { LedgerType } from "@follnexa/core";
import { nowIso, newId, transaction } from "./util";

export class InsufficientPointsError extends Error {
  constructor() {
    super("insufficient_points");
    this.name = "InsufficientPointsError";
  }
}

export interface ApplyPointsInput {
  userId: string;
  amount: number;
  type: LedgerType;
  description: string;
  idempotencyKey: string;
  referenceType?: string | null;
  referenceId?: string | null;
  createdBy?: string | null;
}

export interface ApplyPointsResult {
  balance: number;
  transactionId: string;
  duplicate: boolean;
}

/**
 * The only supported way to change a balance. The ledger row and the cached
 * balance are written in one SQLite transaction; a UNIQUE idempotency key makes
 * retries (double-submit, webhook replay) harmless.
 */
export function applyPoints(db: DatabaseSync, input: ApplyPointsInput): ApplyPointsResult {
  if (!Number.isSafeInteger(input.amount) || input.amount === 0) {
    throw new Error("invalid_points_amount");
  }
  return transaction(db, () => {
    const existing = db
      .prepare("SELECT id, balance_after FROM transactions WHERE idempotency_key = ?")
      .get(input.idempotencyKey) as { id: string; balance_after: number } | undefined;
    if (existing) {
      return { balance: existing.balance_after, transactionId: existing.id, duplicate: true };
    }

    const user = db
      .prepare("SELECT id, points_balance FROM users WHERE id = ?")
      .get(input.userId) as { id: string; points_balance: number } | undefined;
    if (!user) throw new Error("user_not_found");

    const nextBalance = user.points_balance + input.amount;
    if (!Number.isSafeInteger(nextBalance)) throw new Error("points_overflow");
    if (nextBalance < 0) throw new InsufficientPointsError();

    const timestamp = nowIso();
    db.prepare("UPDATE users SET points_balance = ?, updated_at = ? WHERE id = ?").run(
      nextBalance,
      timestamp,
      input.userId,
    );
    const id = newId();
    db.prepare(
      `INSERT INTO transactions
        (id, user_id, amount, type, reference_type, reference_id, description, balance_after, idempotency_key, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      input.userId,
      input.amount,
      input.type,
      input.referenceType ?? null,
      input.referenceId ?? null,
      input.description,
      nextBalance,
      input.idempotencyKey,
      input.createdBy ?? null,
      timestamp,
    );
    return { balance: nextBalance, transactionId: id, duplicate: false };
  });
}

export function getBalance(db: DatabaseSync, userId: string): number {
  const row = db.prepare("SELECT points_balance FROM users WHERE id = ?").get(userId) as
    | { points_balance: number }
    | undefined;
  return row?.points_balance ?? 0;
}
