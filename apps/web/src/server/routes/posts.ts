import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { HTTPException } from "hono/http-exception";
import { authMiddleware } from "@/lib/auth-middleware";
import type { RouteRegister } from "../context";

export const registerPostRoutes: RouteRegister = (app, useCases) => {
  app.get(
    "/posts",
    zValidator(
      "query",
      z.object({
        limit: z
          .string()
          .optional()
          .transform((v) => (v ? parseInt(v) : 10)),
        offset: z
          .string()
          .optional()
          .transform((v) => (v ? parseInt(v) : 0)),
        status: z.enum(["draft", "published", "archived"]).optional(),
        q: z.string().optional(),
        tag: z.string().optional(),
      }),
    ),
    async (c) => {
      const { limit, offset, status, q, tag } = c.req.valid("query");
      const allPosts = await useCases.post.getAllPosts({
        limit,
        offset,
        status,
        searchQuery: q,
        tagSlug: tag,
      });
      return c.json(allPosts);
    },
  );

  app.get("/posts/:id", async (c) => {
    const id = c.req.param("id");
    const post = await useCases.post.getPostById(id);

    if (!post) {
      throw new HTTPException(404, { message: "Post not found" });
    }

    return c.json(post);
  });

  app.post(
    "/posts",
    authMiddleware,
    zValidator(
      "json",
      z.object({
        title: z.string().min(1),
        content: z.string().min(1),
        slug: z.string().min(1).optional(),
        status: z.enum(["draft", "published", "archived"]).optional(),
        tagNames: z.array(z.string()).optional(),
      }),
    ),
    async (c) => {
      const body = c.req.valid("json");
      const session = c.get("session");

      const newPost = await useCases.post.createPost({
        ...body,
        authorId: session.user.id,
      });

      return c.json(newPost, 201);
    },
  );

  app.put(
    "/posts/:id",
    authMiddleware,
    zValidator(
      "json",
      z.object({
        title: z.string().min(1).optional(),
        content: z.string().min(1).optional(),
        slug: z.string().min(1).optional(),
        status: z.enum(["draft", "published", "archived"]).optional(),
        tagNames: z.array(z.string()).optional(),
      }),
    ),
    async (c) => {
      const id = c.req.param("id");
      const body = c.req.valid("json");

      const updatedPost = await useCases.post.updatePost(id, {
        ...body,
        updatedAt: new Date(),
      });

      if (!updatedPost) {
        throw new HTTPException(404, { message: "Post not found" });
      }

      return c.json(updatedPost);
    },
  );

  app.delete("/posts/:id", authMiddleware, async (c) => {
    const id = c.req.param("id");

    try {
      await useCases.post.deletePost(id);
      return c.json({ message: "Post deleted successfully" });
    } catch {
      throw new HTTPException(404, { message: "Post not found" });
    }
  });
};
