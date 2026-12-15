import { afterEach, describe, expect, it } from "vitest";
import type { DatabaseSync } from "node:sqlite";
import { createDatabase } from "../src/server/db";
import { loginSchema } from "@follnexa/core";
import { loginUser, registerUser } from "../src/server/services/auth";
import { consumeRateLimit } from "../src/server/rate-limit";
import { ApiError } from "../src/server/http";

/**
 * Web API error-state tests for authentication and registration.
 *
 * These tests exercise the REAL server handlers:
 *   - `loginUser` / `registerUser` throw `ApiError` on business failures
 *   - `consumeRateLimit` throws `ApiError(429, "rate_limited")` over the limit
 *   - `loginSchema` (Zod) rejects malformed/empty input
 *
 * No mocks, no stubs, no fabricated result shapes.
 */

let db: DatabaseSync | undefined;

afterEach(() => {
  db?.close();
  db = undefined;
});

function expectApiError(error: unknown, status: number, code: string) {
  expect(error).toBeInstanceOf(ApiError);
  const apiError = error as ApiError;
  expect(apiError.status).toBe(status);
  expect(apiError.code).toBe(code);
}

const meta = { ip: "127.0.0.1", userAgent: "FollnexaTest/1.0" };
const credentials = {
  name: "Test User",
  email: "test@example.test",
  password: "password123",
};

describe("Auth API Error States", () => {
  it("throws 401 invalid_credentials for wrong password", async () => {
    db = createDatabase(":memory:");
    await registerUser(db, credentials, meta);

    try {
      await loginUser(db, { email: credentials.email, password: "wrong-password" }, meta);
      throw new Error("expected login to fail");
    } catch (error) {
      expectApiError(error, 401, "invalid_credentials");
    }
  });

  it("throws 409 email_taken for duplicate registration", async () => {
    db = createDatabase(":memory:");
    const first = await registerUser(db, credentials, meta);
    expect(first.user.email).toBe(credentials.email);

    try {
      await registerUser(db, { ...credentials, name: "Another User" }, meta);
      throw new Error("expected registration to fail");
    } catch (error) {
      expectApiError(error, 409, "email_taken");
    }
  });

  it("throws 429 rate_limited after exceeding the per-email login limit", () => {
    db = createDatabase(":memory:");
    const email = "rate@example.test";

    for (let i = 0; i < 8; i++) {
      const result = consumeRateLimit(db, "login:email", email, 8, 900);
      expect(result.remaining).toBeGreaterThanOrEqual(0);
    }

    // The 9th attempt within the same window crosses the limit of 8.
    try {
      consumeRateLimit(db, "login:email", email, 8, 900);
      throw new Error("expected rate limit to trigger");
    } catch (error) {
      expectApiError(error, 429, "rate_limited");
    }
  });

  it("rejects malformed email in the login schema", () => {
    const result = loginSchema.safeParse({ email: "not-an-email", password: "password123" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.join(".") === "email")).toBe(true);
    }
  });

  it("rejects empty email in the login schema", () => {
    const result = loginSchema.safeParse({ email: "", password: "password123" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.join(".") === "email")).toBe(true);
    }
  });
});
