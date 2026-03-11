import { Hono } from "hono";
import { handle } from "hono/vercel";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { registerPlugins } from "@/lib/plugins";
import { auth } from "@/auth";
import { authMiddleware, adminOnlyMiddleware } from "@/lib/auth-middleware";
import { allPlugins } from "@/plugins";
import { DrizzlePostRepository } from "@/infrastructure/repositories/drizzle-post-repository";
import { DrizzleUserRepository } from "@/infrastructure/repositories/drizzle-user-repository";
import { DrizzleThemeSettingsRepository } from "@/infrastructure/repositories/drizzle-theme-settings-repository";
import { PostUseCases } from "@/usecases/post/post-usecases";
import { AuthorUseCases } from "@/usecases/author/author-usecases";
import { ThemeUseCases } from "@/usecases/theme/theme-usecases";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

const app = new Hono<{ Variables: { session: any } }>().basePath("/api");

function getR2Bucket(): R2Bucket | null {
  try {
    const { env } = getCloudflareContext();
    return env.R2;
  } catch {
    return null;
  }
}

// DI
const postRepository = new DrizzlePostRepository();
const postUseCases = new PostUseCases(postRepository);
const userRepository = new DrizzleUserRepository();
const authorUseCases = new AuthorUseCases(userRepository);
const themeSettingsRepository = new DrizzleThemeSettingsRepository();
const themeUseCases = new ThemeUseCases(themeSettingsRepository);

// Initialize Plugins
registerPlugins(allPlugins, app);

app.get("/posts", async (c) => {
  const allPosts = await postUseCases.getAllPosts();
  return c.json(allPosts);
});

app.get("/posts/:id", async (c) => {
  const id = c.req.param("id");
  const post = await postUseCases.getPostById(id);

  if (!post) {
    return c.json({ error: "Post not found" }, 404);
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
    }),
  ),
  async (c) => {
    const body = c.req.valid("json");
    const session = c.get("session") as any;

    const newPost = await postUseCases.createPost({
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
    }),
  ),
  async (c) => {
    const id = c.req.param("id");
    const body = c.req.valid("json");

    const updatedPost = await postUseCases.updatePost(id, {
      ...body,
      updatedAt: new Date(),
    });

    if (!updatedPost) {
      return c.json({ error: "Post not found" }, 404);
    }

    return c.json(updatedPost);
  },
);

app.delete("/posts/:id", authMiddleware, async (c) => {
  const id = c.req.param("id");

  try {
    await postUseCases.deletePost(id);
    return c.json({ message: "Post deleted successfully" });
  } catch (e) {
    return c.json({ error: "Post not found" }, 404);
  }
});

// Author profile routes
app.get("/author/profile", authMiddleware, async (c) => {
  const session = c.get("session") as any;
  const user = await authorUseCases.getAuthorProfile(session.user.id);

  if (!user) {
    return c.json({ error: "User not found" }, 404);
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
      websiteUrl: z
        .string()
        .url()
        .max(200)
        .nullable()
        .optional()
        .or(z.literal("")),
      socialLinks: z
        .object({
          twitter: z.string().max(200).optional(),
          github: z.string().max(200).optional(),
          instagram: z.string().max(200).optional(),
        })
        .nullable()
        .optional(),
      image: z.string().url().max(500).nullable().optional().or(z.literal("")),
    }),
  ),
  async (c) => {
    const session = c.get("session") as any;
    const body = c.req.valid("json");

    const updated = await authorUseCases.updateAuthorProfile(
      session.user.id,
      body,
    );

    if (!updated) {
      return c.json({ error: "User not found" }, 404);
    }

    return c.json({
      displayName: updated.displayName,
      bio: updated.bio,
      websiteUrl: updated.websiteUrl,
      socialLinks: updated.socialLinks,
      image: updated.image,
      name: updated.name,
      email: updated.email,
    });
  },
);

// Theme settings routes
app.get("/theme/settings", async (c) => {
  const settings = await themeUseCases.getThemeSettings();
  return c.json(settings);
});

app.put(
  "/theme/settings",
  authMiddleware,
  zValidator(
    "json",
    z.object({
      colors: z
        .object({
          primary: z.string(),
          background: z.string(),
          foreground: z.string(),
          accent: z.string(),
          muted: z.string(),
        })
        .optional(),
      typography: z
        .object({
          fontFamily: z.string(),
          fontSize: z.string(),
          headingFontFamily: z.string(),
          lineHeight: z.string(),
        })
        .optional(),
      layout: z
        .object({
          maxWidth: z.string(),
          headerStyle: z.enum(["simple", "centered", "logo-left"]),
          footerStyle: z.enum(["minimal", "columns", "centered"]),
        })
        .optional(),
    }),
  ),
  async (c) => {
    const body = c.req.valid("json");
    const updated = await themeUseCases.updateThemeSettings(body);
    return c.json(updated);
  },
);

// R2 Upload endpoint
app.post("/upload", authMiddleware, async (c) => {
  const r2 = getR2Bucket();
  if (!r2) {
    return c.json({ error: "R2 bucket not configured" }, 500);
  }

  const formData = await c.req.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return c.json({ error: "No file provided" }, 400);
  }

  const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    return c.json({ error: "Invalid file type" }, 400);
  }

  const timestamp = Date.now();
  const randomId = crypto.randomUUID().slice(0, 8);
  const extension = file.name.split(".").pop() || "bin";
  const key = `uploads/${timestamp}-${randomId}.${extension}`;

  await r2.put(key, file.stream(), {
    httpMetadata: { contentType: file.type },
  });

  const publicUrl = process.env.R2_PUBLIC_URL || "";
  const url = publicUrl ? `${publicUrl}/${key}` : `/api/file/${key}`;

  return c.json({ url, key }, 201);
});

app.get("/file/*", async (c) => {
  const r2 = getR2Bucket();
  if (!r2) {
    return c.json({ error: "R2 bucket not configured" }, 500);
  }

  const key = c.req.path.replace("/api/file/", "");
  const object = await r2.get(key);

  if (!object) {
    return c.json({ error: "File not found" }, 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);

  return new Response(object.body, { headers });
});

// User management routes (admin only)
app.get("/users", adminOnlyMiddleware, async (c) => {
  const allUsers = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      image: users.image,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users);

  return c.json(allUsers);
});

app.put(
  "/users/:id/role",
  adminOnlyMiddleware,
  zValidator(
    "json",
    z.object({
      role: z.enum(["admin", "editor", "viewer"]),
    }),
  ),
  async (c) => {
    const targetId = c.req.param("id");
    const { role } = c.req.valid("json");
    const session = c.get("session") as any;

    if (targetId === session.user.id) {
      return c.json({ error: "Cannot change your own role" }, 400);
    }

    const [updated] = await db
      .update(users)
      .set({ role })
      .where(eq(users.id, targetId))
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
      });

    if (!updated) {
      return c.json({ error: "User not found" }, 404);
    }

    return c.json(updated);
  },
);

app.delete("/users/:id", adminOnlyMiddleware, async (c) => {
  const targetId = c.req.param("id");
  const session = c.get("session") as any;

  if (targetId === session.user.id) {
    return c.json({ error: "Cannot delete yourself" }, 400);
  }

  const [deleted] = await db
    .delete(users)
    .where(eq(users.id, targetId))
    .returning({ id: users.id });

  if (!deleted) {
    return c.json({ error: "User not found" }, 404);
  }

  return c.json({ message: "User deleted successfully" });
});

// Add more routes here

export default app;
export type AppType = typeof app;
