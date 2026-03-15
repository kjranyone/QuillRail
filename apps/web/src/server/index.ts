import { Hono } from "hono";
import { handle } from "hono/vercel";
import { HTTPException } from "hono/http-exception";
import { registerPlugins } from "@/lib/plugins";
import { allPlugins } from "@/plugins";

import { DrizzlePostRepository } from "@/infrastructure/repositories/drizzle-post-repository";
import { DrizzleUserRepository } from "@/infrastructure/repositories/drizzle-user-repository";
import { DrizzleThemeSettingsRepository } from "@/infrastructure/repositories/drizzle-theme-settings-repository";
import { DrizzleTokenRepository } from "@/infrastructure/repositories/drizzle-token-repository";
import { PostUseCases } from "@/usecases/post/post-usecases";
import { AuthorUseCases } from "@/usecases/author/author-usecases";
import { ThemeUseCases } from "@/usecases/theme/theme-usecases";
import { PasswordResetUseCases } from "@/usecases/auth/password-reset-usecases";

import type { AppHono, UseCases } from "./context";
import { registerRateLimitMiddleware } from "./middleware/rate-limit";
import { registerPostRoutes } from "./routes/posts";
import { registerMediaRoutes } from "./routes/media";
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
  console.error(`${err}`);
  if (err instanceof HTTPException) {
    return err.getResponse();
  }
  return c.json({ error: err.message || "Internal Server Error" }, 500);
});

const postRepository = new DrizzlePostRepository();
const userRepository = new DrizzleUserRepository();
const themeSettingsRepository = new DrizzleThemeSettingsRepository();
const tokenRepository = new DrizzleTokenRepository();

const useCases: UseCases = {
  post: new PostUseCases(postRepository),
  author: new AuthorUseCases(userRepository),
  theme: new ThemeUseCases(themeSettingsRepository),
  passwordReset: new PasswordResetUseCases(userRepository, tokenRepository),
};

registerPlugins(allPlugins, app);
registerRateLimitMiddleware(app);
registerPostRoutes(app, useCases);
registerMediaRoutes(app, useCases);
registerAuthorRoutes(app, useCases);
registerThemeRoutes(app, useCases);
registerAuthRoutes(app, useCases);

export const GET = handle(app);
export const POST = handle(app);
export const PUT = handle(app);
export const DELETE = handle(app);

export default app;
