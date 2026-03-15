import { auth } from "@/auth";
import { createMiddleware } from "hono/factory";

interface SessionUser {
  id: string;
  name?: string | null;
  email?: string | null;
  role: "admin" | "editor" | "viewer";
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
