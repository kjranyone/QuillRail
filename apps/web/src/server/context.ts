import type { Hono } from "hono";
import { PostUseCases } from "@/usecases/post/post-usecases";
import { AuthorUseCases } from "@/usecases/author/author-usecases";
import { ThemeUseCases } from "@/usecases/theme/theme-usecases";
import { PasswordResetUseCases } from "@/usecases/auth/password-reset-usecases";
import type { SessionUser } from "@/types/session";

export interface Session {
  user: SessionUser;
}

export interface AppContext {
  Variables: {
    session: Session;
  };
}

export interface UseCases {
  post: PostUseCases;
  author: AuthorUseCases;
  theme: ThemeUseCases;
  passwordReset: PasswordResetUseCases;
}

export type AppHono = Hono<AppContext>;

export type RouteRegister = (app: AppHono, useCases: UseCases) => void;
