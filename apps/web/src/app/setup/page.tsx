import { db } from "@/db";
import { users } from "@/db/schema";
import { count } from "drizzle-orm";
import { redirect } from "next/navigation";
import SetupForm from "./setup-form";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const [result] = await db.select({ count: count() }).from(users);

  if (result.count > 0) {
    redirect("/admin/posts");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full p-8 bg-white rounded-lg shadow">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">QuillRail</h1>
          <p className="mt-2 text-gray-600">初期セットアップ</p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-md p-4 mb-6">
          <p className="text-sm text-blue-800">
            ようこそ！QuillRailの初期設定を行います。
            管理者アカウントを作成してください。
          </p>
        </div>

        <SetupForm />
      </div>
    </div>
  );
}
