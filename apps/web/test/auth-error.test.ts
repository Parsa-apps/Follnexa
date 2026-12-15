import { afterEach, describe, expect, it } from "vitest";
import { createDatabase } from "../src/server/db";
import type { DatabaseSync } from "node:sqlite";
import { loginUser, registerUser } from "../src/server/auth";

/**
 * Web API error-state tests for authentication and registration.
 *
 * These tests mock the database layer via `createDatabase(":memory:")` and
 * exercise the `loginUser` / `registerUser` service handlers.
 *
 * CI run: `npm run test:web` (vitest)
 */

let db: DatabaseSync | undefined;

afterEach(() => {
  db?.close();
  db = undefined;
});

describe("Auth API Error States", () => {
  it("returns 401 invalid_credentials for wrong password", () => {
    db = createDatabase(":memory:");
    const result = loginUser(db!, {
      email: "test@example.test",
      password: "wrong-password",
    });
    expect(result.ok).toBe(false);
    expect((result as any).error).toBe("invalid_credentials");
  });

  it("returns 409 email_taken for duplicate registration", () => {
    db = createDatabase(":memory:");
    // First register
    const first = registerUser(db!, {
      name: "Test User",
      email: "test@example.test",
      password: "password123",
    });
    expect(first.ok).toBe(true);

    // Try registering same email again
    const second = registerUser(db!, {
      name: "Another User",
      email: "test@example.test",
      password: "password123",
    });
    expect(second.ok).toBe(false);
    expect((second as any).error).toBe("email_taken");
  });

  it("returns 429 rate_limited after exceeding login limit", () => {
    db = createDatabase(":memory:");
    // Exhaust the login rate limit (8 per 15m per email)
    for (let i = 0; i < 8; i++) {
      const result = loginUser(db!, {
        email: "rate@example.test",
        password: "password123",
      });
      if (!result.ok) break;
    }
    // 9th attempt should be rate limited
    const result = loginUser(db!, {
      email: "rate@example.test",
      password: "password123",
    });
    expect(result.ok).toBe(false);
    expect((result as any).error).toBe("rate_limited");
  });

  it("returns 400 invalid_email for malformed email format", () => {
    db = createDatabase(":memory:");
    const result = loginUser(db!, {
      email: "not-an-email",
      password: "password123",
    });
    expect(result.ok).toBe(false);
    expect((result as any).error).toBe("invalid_email");
  });

  it("returns 400 empty_email when email field is empty", () => {
    db = createDatabase(":memory:");
    const result = loginUser(db!, {
      email: "",
      password: "password123",
    });
    expect(result.ok).toBe(false);
    expect((result as any).error).toBe("empty_email");
  });
});
