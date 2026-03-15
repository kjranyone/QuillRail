import type { AppHono } from "../context";
import { HTTPException } from "hono/http-exception";
import { getCloudflareContext } from "@opennextjs/cloudflare";

async function getKV(): Promise<KVNamespace | null> {
  try {
    const { env } = getCloudflareContext();
    return (env as { RATE_LIMIT_KV?: KVNamespace }).RATE_LIMIT_KV ?? null;
  } catch {
    return null;
  }
}

const WINDOW_SECONDS = 60;
const MAX_REQUESTS = 100;

export function registerRateLimitMiddleware(app: AppHono): void {
  app.use("*", async (c, next) => {
    const kv = await getKV();

    if (!kv) {
      await next();
      return;
    }

    // On Cloudflare Workers, cf-connecting-ip is always set by the edge
    // and cannot be spoofed. X-Forwarded-For / X-Real-IP are client-settable
    // and must not be trusted for rate limiting.
    const ip = c.req.header("cf-connecting-ip") || "unknown";
    const key = `ratelimit:${ip}`;
    const now = Math.floor(Date.now() / 1000);
    const windowKey = `${key}:${now}`;

    try {
      // Note: KV get+put is not atomic. Under high concurrency, the counter
      // may slightly exceed MAX_REQUESTS. This is an acceptable trade-off
      // for KV-based rate limiting. For stricter enforcement, consider
      // using Cloudflare Workers Rate Limiting API or Durable Objects.
      const current = await kv.get<number>(windowKey);
      const count = (current ?? 0) + 1;

      if (count > MAX_REQUESTS) {
        throw new HTTPException(429, { message: "Too Many Requests" });
      }

      await kv.put(windowKey, count.toString(), {
        expirationTtl: WINDOW_SECONDS + 1,
      });
    } catch (err) {
      if (err instanceof HTTPException) throw err;
      // On KV errors, allow the request through rather than blocking
      await next();
      return;
    }

    await next();
  });
}
