import { Hono } from "hono";
import { handle } from "hono/vercel";
import { HTTPException } from "hono/http-exception";
import { registerPlugins } from "@/lib/plugins";
import { allPlugins } from "@/plugins";
import { useCases, postRepository, userRepository } from "@/lib/usecases";

import type { AppHono } from "./context";
import { registerRateLimitMiddleware } from "./middleware/rate-limit";
import { registerPostRoutes } from "./routes/posts";
import { registerMediaRoutes } from "./routes/media";
import { registerUserRoutes } from "./routes/users";
import { registerAuthorRoutes } from "./routes/author";
import { registerThemeRoutes } from "./routes/theme";
import { registerAuthRoutes } from "./routes/auth";

const app: AppHono = new Hono<{
  Variables: {
    session: {
      user: {
        id: string;
        name?: string | null;
        email?: string | null;
        role: "admin" | "editor" | "viewer";
      };
    };
  };
}>().basePath("/api");

app.onError((err, c) => {
  console.error(`[API Error] ${err.message || "Unknown error"}`, err);

  if (err instanceof HTTPException) {
    return err.getResponse();
  }

  return c.json({ error: "Internal Server Error" }, 500);
});

registerPlugins(allPlugins, app, useCases, {
  post: postRepository,
  user: userRepository,
});
registerRateLimitMiddleware(app);
registerPostRoutes(app, useCases);
registerMediaRoutes(app, useCases);
registerUserRoutes(app, useCases);
registerAuthorRoutes(app, useCases);
registerThemeRoutes(app, useCases);
registerAuthRoutes(app, useCases);

export const GET = handle(app);
export const POST = handle(app);
export const PUT = handle(app);
export const DELETE = handle(app);

export default app;
