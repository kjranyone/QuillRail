import { drizzle } from "drizzle-orm/d1";
import { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import * as schema from "./schema";
import { getCloudflareContext } from "@opennextjs/cloudflare";

type DbInstance = ReturnType<typeof drizzle<typeof schema>>;

let cachedDb: DbInstance | null = null;
let cachedDbBinding: D1Database | null = null;

function getDb(): DbInstance {
  const { env } = getCloudflareContext();

  if (!env.DB) {
    throw new Error(
      "D1 database binding 'DB' is not available. " +
        "Please ensure it's configured in wrangler.jsonc and " +
        "that you are running with correctly configured environment.",
    );
  }

  if (cachedDb && cachedDbBinding === env.DB) {
    return cachedDb;
  }

  cachedDb = drizzle(env.DB, { schema });
  cachedDbBinding = env.DB;
  return cachedDb;
}

export { getDb };

const proxyTarget = Object.create(BaseSQLiteDatabase.prototype) as DbInstance;

export const db: DbInstance = new Proxy(proxyTarget, {
  get(target, prop, receiver) {
    return Reflect.get(getDb(), prop, receiver);
  },
});
