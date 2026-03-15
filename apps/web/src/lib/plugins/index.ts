import type { Hono } from "hono";
import { HookSystem, hooks } from "./hooks";

export interface PluginContext {
  app?: Hono;
  hooks: HookSystem;
}

export interface Plugin {
  name: string;
  setup: (context: PluginContext) => void | Promise<void>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const registerPlugins = async (plugins: Plugin[], app?: Hono<any>) => {
  for (const plugin of plugins) {
    if (hooks.isPluginRegistered(plugin.name)) continue;

    console.log(`Registering plugin: ${plugin.name}`);
    await plugin.setup({ app, hooks });
    hooks.markPluginRegistered(plugin.name);
  }
};

export { hooks };
