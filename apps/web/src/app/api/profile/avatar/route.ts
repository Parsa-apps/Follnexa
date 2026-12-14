import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { getDb } from "@/server/db";
import { ApiError, clientIp, handleApi, ok } from "@/server/http";
import { requireUser } from "@/server/auth";
import { audit } from "@/server/audit";
import { nowIso } from "@/server/util";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 2 * 1024 * 1024;

function detectImage(buffer: Buffer): { ext: string; mime: string } | null {
  if (buffer.length > 4 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  if (buffer.length > 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { ext: "png", mime: "image/png" };
  }
  if (buffer.length > 12 && buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser();
    const form = await request.formData();
    // Accept both the web field name ("avatar") and the Android client field name ("file").
    const file = form.get("avatar") ?? form.get("file");
    if (!(file instanceof File)) throw new ApiError(422, "file_required", "Choose an image to upload.");
    if (file.size <= 0 || file.size > MAX_BYTES) throw new ApiError(413, "file_too_large", "Image must be smaller than 2 MB.");
    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectImage(buffer);
    if (!detected) throw new ApiError(415, "unsupported_media", "Only JPEG, PNG or WebP images are accepted.");
    const dir = process.env.FOLLNEXA_UPLOAD_DIR ?? path.join(process.cwd(), "data", "uploads");
    mkdirSync(dir, { recursive: true });
    const name = `${user.id.replace(/[^a-f0-9]/gi, "").slice(0, 8)}-${randomUUID()}.${detected.ext}`;
    writeFileSync(path.join(dir, name), buffer, { mode: 0o600 });
    const url = `/api/files/${name}`;
    getDb().prepare("UPDATE users SET avatar_url = ?, updated_at = ? WHERE id = ?").run(url, nowIso(), user.id);
    audit(getDb(), {
      actorId: user.id,
      action: "profile.avatar.updated",
      entity: "user",
      entityId: user.id,
      ip: clientIp(request),
      metadata: { bytes: file.size, mime: detected.mime },
    });
    return ok({ avatarUrl: url });
  })(request);
}

export async function DELETE(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser();
    getDb().prepare("UPDATE users SET avatar_url = NULL, updated_at = ? WHERE id = ?").run(nowIso(), user.id);
    audit(getDb(), { actorId: user.id, action: "profile.avatar.removed", entity: "user", entityId: user.id });
    return ok({ avatarUrl: null });
  })(request);
}
