import { Hono } from "hono";
import { handle } from "hono/vercel";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { registerPlugins } from "@/lib/plugins";
import { authMiddleware, adminOnlyMiddleware } from "@/lib/auth-middleware";
import { allPlugins } from "@/plugins";
import { DrizzlePostRepository } from "@/infrastructure/repositories/drizzle-post-repository";
import { DrizzleUserRepository } from "@/infrastructure/repositories/drizzle-user-repository";
import { DrizzleThemeSettingsRepository } from "@/infrastructure/repositories/drizzle-theme-settings-repository";
import { DrizzleTokenRepository } from "@/infrastructure/repositories/drizzle-token-repository";
import { PostUseCases } from "@/usecases/post/post-usecases";
import { AuthorUseCases } from "@/usecases/author/author-usecases";
import { ThemeUseCases } from "@/usecases/theme/theme-usecases";
import { PasswordResetUseCases } from "@/usecases/auth/password-reset-usecases";
import { HTTPException } from "hono/http-exception";

const app = new Hono<{ Variables: { session: any } }>().basePath("/api");

// Standardized Error Handling
app.onError((err, c) => {
  console.error(`${err}`);
  if (err instanceof HTTPException) {
    return err.getResponse();
  }
  return c.json({ error: err.message || "Internal Server Error" }, 500);
});

function getR2Bucket(): R2Bucket | null {
  try {
    const { env } = getCloudflareContext();
    return (env as any).R2;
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
const tokenRepository = new DrizzleTokenRepository();
const passwordResetUseCases = new PasswordResetUseCases(userRepository, tokenRepository);

// Initialize Plugins
registerPlugins(allPlugins, app);

// Rate Limiting (Simple Implementation for Edge)
const rateLimitMap = new Map<string, { count: number; reset: number }>();
app.use("*", async (c, next) => {
  const ip = c.req.header("x-forwarded-for") || "unknown";
  const now = Date.now();
  const limit = 100; // 100 requests
  const window = 60 * 1000; // per 1 minute

  const record = rateLimitMap.get(ip) || { count: 0, reset: now + window };

  if (now > record.reset) {
    record.count = 1;
    record.reset = now + window;
  } else {
    record.count++;
  }

  rateLimitMap.set(ip, record);

  if (record.count > limit) {
    throw new HTTPException(429, { message: "Too Many Requests" });
  }

  await next();
});

// Post routes with Pagination, Search, and Tag
app.get(
  "/posts",
  zValidator(
    "query",
    z.object({
      limit: z.string().optional().transform((v) => (v ? parseInt(v) : 10)),
      offset: z.string().optional().transform((v) => (v ? parseInt(v) : 0)),
      status: z.enum(["draft", "published", "archived"]).optional(),
      q: z.string().optional(),
      tag: z.string().optional(),
    }),
  ),
  async (c) => {
    const { limit, offset, status, q, tag } = c.req.valid("query");
    const allPosts = await postUseCases.getAllPosts({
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
  const post = await postUseCases.getPostById(id);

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
      tagNames: z.array(z.string()).optional(),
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
      throw new HTTPException(404, { message: "Post not found" });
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
    throw new HTTPException(404, { message: "Post not found" });
  }
});

// Media Upload Route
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

// Author profile routes
app.get("/author/profile", authMiddleware, async (c) => {
  const session = c.get("session") as any;
  const user = await authorUseCases.getAuthorProfile(session.user.id);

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
      socialLinks: z.record(z.string(), z.string()).nullable().optional(),
    }),
  ),
  async (c) => {
    const session = c.get("session") as any;
    const body = c.req.valid("json");

    const updatedUser = await authorUseCases.updateAuthorProfile(
      session.user.id,
      body,
    );

    if (!updatedUser) {
      throw new HTTPException(404, { message: "User not found" });
    }

    return c.json(updatedUser);
  },
);

// Theme settings routes
app.get("/theme-settings", async (c) => {
  const settings = await themeUseCases.getThemeSettings();
  return c.json(settings);
});

// Password Reset Routes
app.post(
  "/auth/forgot-password",
  zValidator(
    "json",
    z.object({
      email: z.string().email(),
    }),
  ),
  async (c) => {
    const { email } = c.req.valid("json");
    await passwordResetUseCases.requestPasswordReset(email);
    return c.json({ message: "If an account exists, a password reset link has been sent." });
  },
);

app.post(
  "/auth/reset-password",
  zValidator(
    "json",
    z.object({
      email: z.string().email(),
      token: z.string().min(1),
      password: z.string().min(8),
    }),
  ),
  async (c) => {
    const { email, token, password } = c.req.valid("json");
    const success = await passwordResetUseCases.resetPassword(email, token, password);

    if (!success) {
      throw new HTTPException(400, { message: "Invalid or expired token" });
    }

    return c.json({ message: "Password has been reset successfully." });
  },
);

app.put(
  "/theme-settings",
  adminOnlyMiddleware,
  zValidator(
    "json",
    z.object({
      siteTitle: z.string().optional(),
      siteDescription: z.string().optional(),
      customCss: z.string().optional(),
      footerText: z.string().optional(),
      colors: z.object({
        primary: z.string().optional(),
        background: z.string().optional(),
        foreground: z.string().optional(),
        accent: z.string().optional(),
        muted: z.string().optional(),
      }).optional(),
      typography: z.object({
        fontFamily: z.string().optional(),
        fontSize: z.string().optional(),
        headingFontFamily: z.string().optional(),
        lineHeight: z.string().optional(),
      }).optional(),
      layout: z.object({
        maxWidth: z.string().optional(),
        headerStyle: z.string().optional(),
        footerStyle: z.string().optional(),
      }).optional(),
    }),
  ),
  async (c) => {
    const body = c.req.valid("json");
    const updatedSettings = await themeUseCases.updateThemeSettings(body as any);
    return c.json(updatedSettings);
  },
);

export const GET = handle(app);
export const POST = handle(app);
export const PUT = handle(app);
export const DELETE = handle(app);

export default app;
