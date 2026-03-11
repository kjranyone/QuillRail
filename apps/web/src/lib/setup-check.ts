import { db } from "@/db";
import { users } from "@/db/schema";
import { count } from "drizzle-orm";

/**
 * ユーザーが一人も存在しない場合、セットアップが必要と判断する
 */
export async function isSetupNeeded(): Promise<boolean> {
  try {
    const [result] = await db.select({ count: count() }).from(users);
    return result.count === 0;
  } catch (error) {
    console.error("Failed to check setup state:", error);
    // DB 接続エラーなどの場合は、セットアップが必要として安全側に倒す
    return true;
  }
}
