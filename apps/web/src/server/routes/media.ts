import { HTTPException } from "hono/http-exception";
import { authMiddleware } from "@/lib/auth-middleware";
import type { RouteRegister } from "../context";
import { getR2Bucket } from "../utils";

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

    const key = `uploads/${Date.now()}-${file.name}`;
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
    const object = await bucket.get(key);

    if (!object) {
      throw new HTTPException(404, { message: "File not found" });
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("etag", object.httpEtag);

    return new Response(object.body, { headers });
  });
};
