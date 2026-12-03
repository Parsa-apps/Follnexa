import { afterEach, describe, expect, it } from "vitest";
import type { DatabaseSync } from "node:sqlite";
import { createDatabase } from "../src/server/db";
import { consumeRateLimit } from "../src/server/rate-limit";
import { ApiError } from "../src/server/http";

let db: DatabaseSync | undefined;

afterEach(() => {
  db?.close();
  db = undefined;
});

describe("consumeRateLimit", () => {
  it("allows requests up to the limit and then returns HTTP 429", () => {
    db = createDatabase(":memory:");

    expect(consumeRateLimit(db, "login", "user@example.test", 3, 60).remaining).toBe(2);
    expect(consumeRateLimit(db, "login", "user@example.test", 3, 60).remaining).toBe(1);
    expect(consumeRateLimit(db, "login", "user@example.test", 3, 60).remaining).toBe(0);

    try {
      consumeRateLimit(db, "login", "user@example.test", 3, 60);
      throw new Error("expected rate limit to trigger");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect((error as ApiError).status).toBe(429);
      expect((error as ApiError).code).toBe("rate_limited");
    }
  });

  it("isolates identifiers and scopes", () => {
    db = createDatabase(":memory:");
    consumeRateLimit(db, "login", "a@example.test", 1, 60);

    expect(consumeRateLimit(db, "login", "b@example.test", 1, 60).remaining).toBe(0);
    expect(consumeRateLimit(db, "signup", "a@example.test", 1, 60).remaining).toBe(0);
  });

  it("does not store the raw identifier", () => {
    db = createDatabase(":memory:");
    consumeRateLimit(db, "login", "secret@example.test", 5, 60);
    const rows = db.prepare("SELECT key FROM rate_limits").all() as { key: string }[];
    expect(rows).toHaveLength(1);
    expect(rows[0]!.key).not.toContain("secret@example.test");
  });
});
