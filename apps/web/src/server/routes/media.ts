import { HTTPException } from "hono/http-exception";
import { authMiddleware } from "@/lib/auth-middleware";

import type { RouteRegister } from "../context";
import { getR2Bucket } from "../utils";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
];

// Magic byte signatures for allowed image types
const MAGIC_BYTES: Record<string, number[][]> = {
  "image/jpeg": [
    [0xff, 0xd8, 0xff], // JPEG SOI marker
  ],
  "image/png": [
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], // PNG signature
  ],
  "image/gif": [
    [0x47, 0x49, 0x46, 0x38, 0x37, 0x61], // GIF87a
    [0x47, 0x49, 0x46, 0x38, 0x39, 0x61], // GIF89a
  ],
  "image/webp": [
    [0x52, 0x49, 0x46, 0x46], // RIFF...WEBP
  ],
};

const MEDIA_RAW_PREFIX = "/api/media/raw/";

async function validateMagicBytes(
  file: File,
  declaredType: string,
): Promise<boolean> {
  const signatures = MAGIC_BYTES[declaredType];
  if (!signatures) return false;

  // Read only the bytes needed for the longest signature (max 8 bytes)
  const maxLen = Math.max(...signatures.map((s) => s.length));
  const buffer = await file.slice(0, maxLen).arrayBuffer();
  const bytes = new Uint8Array(buffer);

  return signatures.some((sig) => {
    if (bytes.length < sig.length) return false;
    return sig.every((byte, i) => bytes[i] === byte);
  });
}

export const registerMediaRoutes: RouteRegister = (app) => {
  app.post("/media/upload", authMiddleware, async (c) => {
    const bucket = getR2Bucket();
    if (!bucket) {
      throw new HTTPException(500, { message: "R2 bucket not configured" });
    }

    const body = await c.req.parseBody();
    const file = body["file"] as File;

    if (!file) {
      throw new HTTPException(400, { message: "No file provided" });
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new HTTPException(400, {
        message: `File too large. Maximum size is ${MAX_FILE_SIZE / 1024 / 1024}MB`,
      });
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      throw new HTTPException(400, {
        message: `Unsupported file type. Allowed: ${ALLOWED_MIME_TYPES.join(", ")}`,
      });
    }

    // Validate magic bytes to prevent Content-Type spoofing
    if (!(await validateMagicBytes(file, file.type))) {
      throw new HTTPException(400, {
        message: `File content does not match declared type: ${file.type}`,
      });
    }

    const ext = file.name.split(".").pop();
    if (!ext || ext.length < 2 || ext.length > 10) {
      throw new HTTPException(400, { message: "Invalid file extension" });
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const key = `uploads/${Date.now()}-${safeName}`;
    await bucket.put(key, file.stream(), {
      httpMetadata: { contentType: file.type },
    });

    return c.json({
      key,
      url: `/api/media/raw/${key}`,
      name: file.name,
      type: file.type,
    });
  });

  app.get("/media/raw/*", async (c) => {
    const bucket = getR2Bucket();
    if (!bucket) {
      throw new HTTPException(500, { message: "R2 bucket not configured" });
    }

    // Use substring instead of replace for precise prefix extraction
    const key = c.req.path.startsWith(MEDIA_RAW_PREFIX)
      ? c.req.path.substring(MEDIA_RAW_PREFIX.length)
      : "";

    if (
      !key ||
      !key.startsWith("uploads/") ||
      key.includes("..") ||
      key.includes("//")
    ) {
      throw new HTTPException(400, { message: "Invalid file key" });
    }

    const object = await bucket.get(key);

    if (!object) {
      throw new HTTPException(404, { message: "File not found" });
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("etag", object.httpEtag);
    // Use attachment to prevent browser from executing uploaded files inline
    headers.set("Content-Disposition", "attachment");

    return new Response(object.body, { headers });
  });
};
