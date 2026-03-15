import { Plugin } from "../lib/plugins";
import type { Post } from "@/domain/models/post";
import type { User } from "@/domain/models/user";

export const loggerPlugin: Plugin = {
  name: "logger-plugin",
  setup: async ({ app, hooks }) => {
    if (app) {
      app.use("*", async (c, next) => {
        const { method, path } = c.req;
        console.log(`[HTTP] ${method} ${path}`);
        await next();
      });
    }

    hooks.addAction("post:after_create", (post: unknown) => {
      const p = post as Post;
      console.log(
        `[Audit] [CREATE] Post "${p.title}" (ID: ${p.id}) by ${p.authorId}`,
      );
    });

    hooks.addAction("post:after_update", (post: unknown) => {
      const p = post as Post;
      console.log(`[Audit] [UPDATE] Post "${p.title}" (ID: ${p.id}) updated`);
    });

    hooks.addAction("post:after_delete", (post: unknown) => {
      const p = post as Post;
      console.log(`[Audit] [DELETE] Post "${p.title}" (ID: ${p.id}) deleted`);
    });

    hooks.addAction("user:login", (user: unknown) => {
      const u = user as User;
      console.log(`[Audit] [LOGIN] User ${u.email} logged in`);
    });
  },
};
