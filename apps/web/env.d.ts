interface CloudflareEnv extends Record<string, unknown> {
  DB: D1Database;
  R2: R2Bucket;
}
