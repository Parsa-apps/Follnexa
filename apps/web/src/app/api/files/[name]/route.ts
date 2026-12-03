import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { NextRequest } from "next/server";
import { fail } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function GET(_request: NextRequest, context: { params: Promise<{ name: string }> }) {
  const { name } = await context.params;
  if (!/^[a-f0-9]{8}-[a-f0-9-]{36}\.(jpg|png|webp)$/i.test(name)) {
    return fail(404, "not_found", "File not found.");
  }
  const dir = process.env.FOLLNEXA_UPLOAD_DIR ?? path.join(process.cwd(), "data", "uploads");
  const file = path.join(dir, name);
  if (!file.startsWith(path.resolve(dir) + path.sep) || !existsSync(file)) {
    return fail(404, "not_found", "File not found.");
  }
  const ext = name.split(".").pop()!;
  const body = readFileSync(file);
  return new Response(body, {
    headers: {
      "Content-Type": MIME[ext] ?? "application/octet-stream",
      "Cache-Control": "public, max-age=86400, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
      "Content-Disposition": "inline",
    },
  });
}
