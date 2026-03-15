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

    const key = c.req.path.replace("/api/media/raw/", "");

    if (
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
    headers.set("Content-Disposition", "inline");

    return new Response(object.body, { headers });
  });
};
