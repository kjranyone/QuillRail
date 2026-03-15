import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { HTTPException } from "hono/http-exception";
import { authMiddleware } from "@/lib/auth-middleware";
import type { RouteRegister } from "../context";

export const registerAuthorRoutes: RouteRegister = (app, useCases) => {
  app.get("/author/profile", authMiddleware, async (c) => {
    const session = c.get("session");
    const user = await useCases.author.getAuthorProfile(session.user.id);

    if (!user) {
      throw new HTTPException(404, { message: "User not found" });
    }

    return c.json({
      displayName: user.displayName,
      bio: user.bio,
      websiteUrl: user.websiteUrl,
      socialLinks: user.socialLinks,
      image: user.image,
      name: user.name,
      email: user.email,
    });
  });

  app.put(
    "/author/profile",
    authMiddleware,
    zValidator(
      "json",
      z.object({
        displayName: z.string().max(100).nullable().optional(),
        bio: z.string().max(500).nullable().optional(),
        websiteUrl: z.string().url().nullable().optional(),
        socialLinks: z
          .object({
            twitter: z.string().optional(),
            github: z.string().optional(),
            instagram: z.string().optional(),
          })
          .nullable()
          .optional(),
      }),
    ),
    async (c) => {
      const session = c.get("session");
      const body = c.req.valid("json");

      const updatedUser = await useCases.author.updateAuthorProfile(
        session.user.id,
        body,
      );

      if (!updatedUser) {
        throw new HTTPException(404, { message: "User not found" });
      }

      return c.json(updatedUser);
    },
  );
};
