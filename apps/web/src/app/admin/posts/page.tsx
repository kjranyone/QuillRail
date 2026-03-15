import { db } from "@/db";
import { posts } from "@/db/schema";
import { desc, count } from "drizzle-orm";
import Link from "next/link";
import { DeleteButton } from "./delete-button";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ page?: string; limit?: string }>;
}

export default async function AdminPostsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page || "1") || 1);
  const limit = Math.max(
    1,
    Math.min(parseInt(params.limit || "10") || 10, 100),
  );
  const offset = (page - 1) * limit;

  const allPosts = await db.query.posts.findMany({
    orderBy: [desc(posts.createdAt)],
    limit: limit,
    offset: offset,
  });

  const [totalCountResult] = await db.select({ value: count() }).from(posts);
  const totalPosts = totalCountResult.value;
  const totalPages = Math.ceil(totalPosts / limit);

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">記事管理</h1>
          <p className="text-sm text-gray-500 mt-1">全 {totalPosts} 件の記事</p>
        </div>
        <Link
          href="/admin/posts/new"
          className="bg-zinc-900 text-white px-4 py-2 rounded-md hover:bg-zinc-800 transition-colors shadow-sm"
        >
          新規記事作成
        </Link>
      </div>

      <div className="bg-white border rounded-lg overflow-hidden shadow-sm">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                タイトル
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                スラッグ
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                ステータス
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                作成日
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {allPosts.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-12 text-center text-gray-500"
                >
                  記事がありません。
                </td>
              </tr>
            ) : (
              allPosts.map((post) => (
                <tr
                  key={post.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-gray-900 line-clamp-1">
                      {post.title}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-500 font-mono text-xs truncate max-w-[120px]">
                      {post.slug}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2.5 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full 
                      ${
                        post.status === "published"
                          ? "bg-green-100 text-green-800"
                          : post.status === "draft"
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {post.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {post.createdAt.toLocaleDateString("ja-JP")}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex gap-3">
                      <Link
                        href={`/admin/posts/${post.id}/edit`}
                        className="text-blue-600 hover:text-blue-800 transition-colors font-medium"
                      >
                        編集
                      </Link>
                      <DeleteButton postId={post.id} />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {totalPages > 1 && (
          <div className="px-6 py-4 bg-gray-50 border-t flex items-center justify-between">
            <div className="text-sm text-gray-500">
              {page} / {totalPages} ページ
            </div>
            <div className="flex gap-2">
              <Link
                href={`/admin/posts?page=${page - 1}&limit=${limit}`}
                className={`px-3 py-1 rounded border bg-white text-sm transition-colors ${
                  page <= 1
                    ? "pointer-events-none opacity-50"
                    : "hover:bg-gray-100 text-gray-700"
                }`}
              >
                前へ
              </Link>
              <Link
                href={`/admin/posts?page=${page + 1}&limit=${limit}`}
                className={`px-3 py-1 rounded border bg-white text-sm transition-colors ${
                  page >= totalPages
                    ? "pointer-events-none opacity-50"
                    : "hover:bg-gray-100 text-gray-700"
                }`}
              >
                次へ
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
