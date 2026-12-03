import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: Record<string, string>;

  constructor(status: number, code: string, message: string, details?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function ok<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json({ ok: true, data }, { ...init, headers: { "Cache-Control": "no-store", ...init?.headers } });
}

export function fail(status: number, code: string, message: string, details?: Record<string, string>): NextResponse {
  return NextResponse.json(
    { ok: false, error: { code, message, details } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function parseBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError(400, "invalid_json", "Request body must be valid JSON.");
  }
  const result = schema.safeParse(body);
  if (!result.success) {
    const details: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join(".") || "form";
      if (!details[key]) details[key] = issue.message;
    }
    throw new ApiError(422, "validation_failed", "Please check the highlighted fields.", details);
  }
  return result.data;
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim().slice(0, 64);
  return request.headers.get("x-real-ip")?.slice(0, 64) ?? "unknown";
}

/**
 * Defence in depth against CSRF: session cookies are SameSite=Lax, and every
 * mutating request with an Origin header must match the request host.
 */
export function assertSameOrigin(request: Request): void {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return;
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    throw new ApiError(403, "cross_site_request", "Cross-site request blocked.");
  }
  const origin = request.headers.get("origin");
  if (!origin) return;
  const host = request.headers.get("host");
  try {
    const originHost = new URL(origin).host;
    if (host && originHost !== host) {
      throw new ApiError(403, "cross_site_request", "Cross-site request blocked.");
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(403, "invalid_origin", "Invalid request origin.");
  }
}

export function handleApi<T>(fn: (request: Request) => Promise<NextResponse<T>> | NextResponse<T>) {
  return async (request: Request): Promise<NextResponse> => {
    try {
      assertSameOrigin(request);
      return await fn(request);
    } catch (error) {
      if (error instanceof ApiError) {
        return fail(error.status, error.code, error.message, error.details);
      }
      if (error instanceof ZodError) {
        return fail(422, "validation_failed", "Please check the form.");
      }
      if (error instanceof Error && error.message === "insufficient_points") {
        return fail(409, "insufficient_points", "Your points balance is too low for this action.");
      }
      if (error instanceof Error && error.message === "user_not_found") {
        return fail(404, "user_not_found", "User not found.");
      }
      console.error("[api] unhandled error", error instanceof Error ? error.message : "unknown");
      return fail(500, "internal_error", "Something went wrong. Please try again.");
    }
  };
}
