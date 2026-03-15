import { getCloudflareContext } from "@opennextjs/cloudflare";

export function getR2Bucket(): R2Bucket | null {
  try {
    const { env } = getCloudflareContext();
    return (env as { R2?: R2Bucket }).R2 ?? null;
  } catch {
    return null;
  }
}
