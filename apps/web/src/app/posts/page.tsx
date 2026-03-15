import { useCases } from "@/lib/usecases";
import Link from "next/link";
import { stripHtml } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

const POSTS_PER_PAGE = 20;

interface PostsPageProps {
  searchParams: Promise<{ q?: string; tag?: string; page?: string }>;
}

export default async function PublicPostsPage({
  searchParams,
}: PostsPageProps) {
  const { q, tag, page: pageStr } = await searchParams;
  const page = Math.max(1, parseInt(pageStr || "1") || 1);
  const offset = (page - 1) * POSTS_PER_PAGE;

  const [publishedPosts, totalCount] = await Promise.all([
    useCases.post.getAllPosts({
      status: "published",
      searchQuery: q,
      tagSlug: tag,
      limit: POSTS_PER_PAGE,
      offset,
    }),
    useCases.post.countPosts({
      status: "published",
      searchQuery: q,
      tagSlug: tag,
    }),
  ]);

  const totalPages = Math.ceil(totalCount / POSTS_PER_PAGE);

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <header className="mb-12">
        <h1 className="text-4xl font-extrabold text-zinc-900 tracking-tight">
          {tag ? `#${tag}` : q ? `"${q}" の検索結果` : "Blog Posts"}
        </h1>
        <p className="text-zinc-500 mt-2 text-lg">
          {publishedPosts.length} 件の記事が見つかりました。
        </p>

        <form action="/posts" className="mt-6 flex gap-2">
          <input
            name="q"
            defaultValue={q}
            placeholder="記事を検索..."
            className="flex-1 px-4 py-2 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-500"
          />
          <button className="px-6 py-2 bg-zinc-900 text-white rounded-lg font-bold">
            検索
          </button>
        </form>
      </header>

      <div className="space-y-16">
        {publishedPosts.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed border-zinc-100 rounded-2xl">
            <p className="text-zinc-400">該当する記事はありませんでした。</p>
            <Link
              href="/posts"
              className="text-blue-500 mt-4 inline-block font-medium"
            >
              全ての記事を見る
            </Link>
          </div>
        ) : (
          publishedPosts.map((post) => (
            <article key={post.id} className="group flex flex-col items-start">
              <div className="flex items-center gap-3 mb-3">
                <time
                  className="text-sm text-zinc-400"
                  dateTime={post.createdAt.toISOString()}
                >
                  {post.createdAt.toLocaleDateString("ja-JP")}
                </time>
                {post.tags &&
                  post.tags.map((tag) => (
                    <Link
                      key={tag.id}
                      href={`/posts?tag=${tag.slug}`}
                      className="text-[10px] font-bold uppercase tracking-widest text-blue-500 bg-blue-50 px-2 py-0.5 rounded"
                    >
                      {tag.name}
                    </Link>
                  ))}
              </div>
              <h2 className="text-2xl font-bold text-zinc-800 group-hover:text-blue-600 transition-colors">
                <Link href={`/posts/${post.slug}`}>{post.title}</Link>
              </h2>
              <Excerpt content={post.content} />
              <Link
                href={`/posts/${post.slug}`}
                className="mt-4 text-sm font-bold text-zinc-900 group-hover:translate-x-1 transition-transform inline-flex items-center gap-1"
              >
                続きを読む <span>→</span>
              </Link>
            </article>
          ))
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-16 flex items-center justify-center gap-4">
          <Link
            href={`/posts?page=${page - 1}${q ? `&q=${q}` : ""}${tag ? `&tag=${tag}` : ""}`}
            className={`px-4 py-2 rounded-lg border border-zinc-200 text-sm hover:bg-zinc-50 ${page <= 1 ? "pointer-events-none opacity-40" : ""}`}
          >
            前へ
          </Link>
          <span className="text-sm text-zinc-500">
            {page} / {totalPages}
          </span>
          <Link
            href={`/posts?page=${page + 1}${q ? `&q=${q}` : ""}${tag ? `&tag=${tag}` : ""}`}
            className={`px-4 py-2 rounded-lg border border-zinc-200 text-sm hover:bg-zinc-50 ${page >= totalPages ? "pointer-events-none opacity-40" : ""}`}
          >
            次へ
          </Link>
        </div>
      )}
    </div>
  );
}

async function Excerpt({ content }: { content: string }) {
  const plain = await stripHtml(content);
  return (
    <p className="mt-3 text-zinc-600 leading-relaxed line-clamp-3">
      {plain.substring(0, 160)}...
    </p>
  );
}
