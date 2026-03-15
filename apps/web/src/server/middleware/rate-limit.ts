import type { AppHono } from "../context";
import { HTTPException } from "hono/http-exception";

const rateLimitMap = new Map<string, { count: number; reset: number }>();

export function registerRateLimitMiddleware(app: AppHono): void {
  app.use("*", async (c, next) => {
    const ip = c.req.header("x-forwarded-for") || "unknown";
    const now = Date.now();
    const limit = 100;
    const window = 60 * 1000;

    const record = rateLimitMap.get(ip) || { count: 0, reset: now + window };

    if (now > record.reset) {
      record.count = 1;
      record.reset = now + window;
    } else {
      record.count++;
    }

    rateLimitMap.set(ip, record);

    if (record.count > limit) {
      throw new HTTPException(429, { message: "Too Many Requests" });
    }

    await next();
  });
}
