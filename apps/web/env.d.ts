interface CloudflareEnv extends Record<string, unknown> {
  DB: D1Database;
  R2: R2Bucket;
  EMAIL_PROVIDER?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  APP_URL?: string;
  AUTH_SECRET?: string;
}
