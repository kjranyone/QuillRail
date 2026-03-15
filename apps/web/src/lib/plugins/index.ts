import type { Hono } from "hono";
import { HookSystem, hooks } from "./hooks";
import type { UseCases } from "@/server/context";
import type { PostRepository } from "@/domain/repositories/post-repository";
import type { UserRepository } from "@/domain/repositories/user-repository";

export interface PluginContext {
  app?: Hono;
  hooks: HookSystem;
  useCases?: UseCases;
  repositories?: {
    post: PostRepository;
    user: UserRepository;
  };
}

export interface Plugin {
  name: string;
  setup: (context: PluginContext) => void | Promise<void>;
}

export const registerPlugins = async (
  plugins: Plugin[],
  app?: Hono,
  useCases?: UseCases,
  repositories?: PluginContext["repositories"],
) => {
  for (const plugin of plugins) {
    if (hooks.isPluginRegistered(plugin.name)) continue;

    console.log(`Registering plugin: ${plugin.name}`);
    await plugin.setup({ app, hooks, useCases, repositories });
    hooks.markPluginRegistered(plugin.name);
  }
};

export { hooks };
