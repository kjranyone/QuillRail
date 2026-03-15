import { auth } from "@/auth";
import { createMiddleware } from "hono/factory";
import type { SessionUser } from "@/types/session";

function isValidOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    // Allow requests with bearer token (non-browser clients like curl, mobile apps)
    const auth = request.headers.get("authorization");
    return !!auth;
  }

  try {
    const reqUrl = new URL(request.url);
    const originUrl = new URL(origin);

    if (originUrl.protocol !== "http:" && originUrl.protocol !== "https:") {
      return false;
    }

    return originUrl.host === reqUrl.host;
  } catch {
    return false;
  }
}

export const authMiddleware = createMiddleware(async (c, next) => {
  const session = await auth();
  if (!session || !session.user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const user = session.user as SessionUser;
  const isWriteOperation = ["POST", "PUT", "DELETE", "PATCH"].includes(
    c.req.method,
  );

  if (isWriteOperation && user.role !== "admin" && user.role !== "editor") {
    return c.json({ error: "Forbidden: Insufficient permissions" }, 403);
  }

  if (isWriteOperation && !isValidOrigin(c.req.raw)) {
    return c.json({ error: "Forbidden: Invalid origin" }, 403);
  }

  c.set("session", session);
  await next();
});

export const adminOnlyMiddleware = createMiddleware(async (c, next) => {
  const session = await auth();
  if (!session || !session.user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const user = session.user as SessionUser;
  if (user.role !== "admin") {
    return c.json({ error: "Forbidden: Admin access required" }, 403);
  }

  c.set("session", session);
  await next();
});
