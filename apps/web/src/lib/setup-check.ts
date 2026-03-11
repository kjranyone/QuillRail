import { db } from "@/db";
import { users } from "@/db/schema";
import { count } from "drizzle-orm";

/**
 * ユーザーが一人も存在しない場合、セットアップが必要と判断する。
 * Middleware などの Edge runtime でも安全に動作するようエラーをハンドリングする。
 */
export async function isSetupNeeded(): Promise<boolean> {
  try {
    const [result] = await db.select({ count: count() }).from(users);
    return result.count === 0;
  } catch (error) {
    // DB へのアクセス自体に失敗した場合は false を返す
    // (Middleware などの限定的な環境でバインディングがない場合など)
    console.error("Setup check (isSetupNeeded) failed or DB not accessible:", error);
    return false;
  }
}
