import { afterEach, describe, expect, it } from "vitest";
import type { DatabaseSync } from "node:sqlite";
import { createDatabase } from "../src/server/db";
import { applyPoints, InsufficientPointsError } from "../src/server/points";

let db: DatabaseSync | undefined;

afterEach(() => {
  db?.close();
  db = undefined;
});

function seedUser(database: DatabaseSync, balance: number): string {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  database
    .prepare(
      `INSERT INTO users
         (id, email, password_hash, name, role, status, points_balance, referral_code, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'member', 'active', ?, ?, ?, ?)`,
    )
    .run(id, `${id}@example.test`, "x", "Test User", balance, `ref-${id}`, now, now);
  return id;
}

function balanceOf(database: DatabaseSync, userId: string): number {
  const row = database.prepare("SELECT points_balance FROM users WHERE id = ?").get(userId) as {
    points_balance: number;
  };
  return row.points_balance;
}

describe("applyPoints", () => {
  it("credits the cached balance and writes a ledger row", () => {
    db = createDatabase(":memory:");
    const userId = seedUser(db, 0);

    const result = applyPoints(db, {
      userId,
      amount: 500,
      type: "signup_bonus",
      description: "Welcome bonus",
      idempotencyKey: "signup:user-1",
    });

    expect(result).toMatchObject({ balance: 500, duplicate: false });
    expect(balanceOf(db, userId)).toBe(500);
    const count = db.prepare("SELECT COUNT(*) AS c FROM transactions WHERE user_id = ?").get(userId) as {
      c: number;
    };
    expect(count.c).toBe(1);
  });

  it("is idempotent: replaying the same key never double-spends", () => {
    db = createDatabase(":memory:");
    const userId = seedUser(db, 0);
    const input = {
      userId,
      amount: 250,
      type: "referral_bonus" as const,
      description: "Referral reward",
      idempotencyKey: "referral:abc",
    };

    const first = applyPoints(db, input);
    const second = applyPoints(db, input);

    expect(first.duplicate).toBe(false);
    expect(second).toMatchObject({ duplicate: true, balance: 250 });
    expect(balanceOf(db, userId)).toBe(250);
    const count = db.prepare("SELECT COUNT(*) AS c FROM transactions WHERE user_id = ?").get(userId) as {
      c: number;
    };
    expect(count.c).toBe(1);
  });

  it("rejects an overspend and leaves the balance untouched", () => {
    db = createDatabase(":memory:");
    const userId = seedUser(db, 100);

    expect(() =>
      applyPoints(db!, {
        userId,
        amount: -500,
        type: "order_spend",
        description: "Order #1",
        idempotencyKey: "order:1",
      }),
    ).toThrow(InsufficientPointsError);

    expect(balanceOf(db!, userId)).toBe(100);
    const count = db!.prepare("SELECT COUNT(*) AS c FROM transactions WHERE user_id = ?").get(userId) as {
      c: number;
    };
    expect(count.c).toBe(0);
  });

  it("rejects a zero or non-integer amount", () => {
    db = createDatabase(":memory:");
    const userId = seedUser(db, 0);

    expect(() =>
      applyPoints(db!, {
        userId,
        amount: 0,
        type: "admin_adjustment",
        description: "noop",
        idempotencyKey: "noop",
      }),
    ).toThrow("invalid_points_amount");

    expect(() =>
      applyPoints(db!, {
        userId,
        amount: 1.5,
        type: "admin_adjustment",
        description: "fractional",
        idempotencyKey: "fractional",
      }),
    ).toThrow("invalid_points_amount");
  });

  it("allows spending down to exactly zero", () => {
    db = createDatabase(":memory:");
    const userId = seedUser(db, 300);

    const result = applyPoints(db, {
      userId,
      amount: -300,
      type: "order_spend",
      description: "Order #2",
      idempotencyKey: "order:2",
    });

    expect(result.balance).toBe(0);
    expect(balanceOf(db, userId)).toBe(0);
  });
});
