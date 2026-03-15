import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { HTTPException } from "hono/http-exception";
import { authMiddleware } from "@/lib/auth-middleware";
import { adminOnlyMiddleware } from "@/lib/auth-middleware";
import type { RouteRegister } from "../context";

export const registerUserRoutes: RouteRegister = (app, useCases) => {
  app.get("/users", authMiddleware, adminOnlyMiddleware, async (c) => {
    const users = await useCases.author.getAllUsers();
    return c.json(users);
  });

  app.put(
    "/users/:id/role",
    authMiddleware,
    adminOnlyMiddleware,
    zValidator(
      "json",
      z.object({
        role: z.enum(["admin", "editor", "viewer"]),
      }),
    ),
    async (c) => {
      const id = c.req.param("id");
      const { role } = c.req.valid("json");
      const updated = await useCases.author.updateUserRole(id, role);
      if (!updated) {
        throw new HTTPException(404, { message: "User not found" });
      }
      return c.json(updated);
    },
  );

  app.delete("/users/:id", authMiddleware, adminOnlyMiddleware, async (c) => {
    const id = c.req.param("id");
    const session = c.get("session");
    if (session.user.id === id) {
      throw new HTTPException(400, {
        message: "Cannot delete your own account",
      });
    }
    await useCases.author.deleteUser(id);
    return c.json({ message: "User deleted" });
  });
};
