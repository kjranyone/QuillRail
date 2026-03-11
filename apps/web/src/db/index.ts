import { drizzle } from "drizzle-orm/d1";
import { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import * as schema from "./schema";
import { getCloudflareContext } from "@opennextjs/cloudflare";

type DbInstance = ReturnType<typeof drizzle<typeof schema>>;

function getDb(): DbInstance {
  const { env } = getCloudflareContext();

  if (!env.DB) {
    throw new Error(
      "D1 database binding 'DB' is not available. " +
        "Please ensure it's configured in wrangler.jsonc and " +
        "that you are running with correctly configured environment.",
    );
  }

  return drizzle(env.DB, { schema });
}

export { getDb };

// Use BaseSQLiteDatabase.prototype so that drizzle-orm's is() type detection
// (used by DrizzleAdapter) can identify this proxy as a SQLite database
// via prototype chain traversal, even before the real D1 instance is available.
const proxyTarget = Object.create(BaseSQLiteDatabase.prototype) as DbInstance;

export const db: DbInstance = new Proxy(proxyTarget, {
  get(target, prop, receiver) {
    return Reflect.get(getDb(), prop, receiver);
  },
});
