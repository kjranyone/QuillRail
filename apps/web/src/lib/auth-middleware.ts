import { auth } from "@/auth";
import { createMiddleware } from "hono/factory";

export const authMiddleware = createMiddleware(async (c, next) => {
  const session = await auth();
  if (!session || !session.user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const user = session.user as any;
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

  const user = session.user as any;
  if (user.role !== "admin") {
    return c.json({ error: "Forbidden: Admin access required" }, 403);
  }

  c.set("session", session);
  await next();
});
