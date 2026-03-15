/**
 * Shared use cases and repository singletons.
 *
 * NOTE: These are instantiated at module import time. This is safe for
 * Cloudflare Workers (single-request isolation) where the D1 binding
 * is resolved lazily via the proxy in `db/index.ts`. If migrating to a
 * long-running Node.js server, switch to lazy initialization or a DI
 * container.
 */
import { DrizzlePostRepository } from "@/infrastructure/repositories/drizzle-post-repository";
import { DrizzleUserRepository } from "@/infrastructure/repositories/drizzle-user-repository";
import { DrizzleThemeSettingsRepository } from "@/infrastructure/repositories/drizzle-theme-settings-repository";
import { DrizzleTokenRepository } from "@/infrastructure/repositories/drizzle-token-repository";
import { PostUseCases } from "@/usecases/post/post-usecases";
import { AuthorUseCases } from "@/usecases/author/author-usecases";
import { ThemeUseCases } from "@/usecases/theme/theme-usecases";
import { PasswordResetUseCases } from "@/usecases/auth/password-reset-usecases";
import type { UseCases } from "@/server/context";

export const postRepository = new DrizzlePostRepository();
export const userRepository = new DrizzleUserRepository();
const themeSettingsRepository = new DrizzleThemeSettingsRepository();
const tokenRepository = new DrizzleTokenRepository();

export const useCases: UseCases = {
  post: new PostUseCases(postRepository),
  author: new AuthorUseCases(userRepository),
  theme: new ThemeUseCases(themeSettingsRepository),
  passwordReset: new PasswordResetUseCases(userRepository, tokenRepository),
};
