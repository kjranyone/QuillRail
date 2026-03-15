import type { Hono } from "hono";
import { PostUseCases } from "@/usecases/post/post-usecases";
import { AuthorUseCases } from "@/usecases/author/author-usecases";
import { ThemeUseCases } from "@/usecases/theme/theme-usecases";
import { PasswordResetUseCases } from "@/usecases/auth/password-reset-usecases";

export interface SessionUser {
  id: string;
  name?: string | null;
  email?: string | null;
  role: "admin" | "editor" | "viewer";
}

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
