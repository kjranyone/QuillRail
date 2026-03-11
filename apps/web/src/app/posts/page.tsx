import { DrizzlePostRepository } from "@/infrastructure/repositories/drizzle-post-repository";
import { PostUseCases } from "@/usecases/post/post-usecases";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function PublicPostsPage() {
  const postRepository = new DrizzlePostRepository();
  const postUseCases = new PostUseCases(postRepository);
  
  // 公開済みの記事のみを取得するのが本来ですが、
  // 現状は全取得し、フィルターがかかることを期待します
  const allPosts = await postUseCases.getAllPosts();
  const publishedPosts = allPosts.filter(p => p.status === 'published');

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <header className="mb-12">
        <h1 className="text-4xl font-extrabold text-zinc-900 tracking-tight">Blog Posts</h1>
        <p className="text-zinc-500 mt-2 text-lg">最新の投稿をお届けします。</p>
      </header>

      <div className="space-y-10">
        {publishedPosts.length === 0 ? (
          <p className="text-zinc-500 py-12 text-center border-2 border-dashed border-zinc-200 rounded-xl">
            まだ投稿がありません。
          </p>
        ) : (
          publishedPosts.map((post) => (
            <article key={post.id} className="group relative flex flex-col items-start">
              <h2 className="text-2xl font-bold text-zinc-800 group-hover:text-blue-600 transition-colors">
                <Link href={`/posts/${post.slug}`}>
                  <span className="absolute -inset-x-4 -inset-y-6 z-20 sm:-inset-x-6 sm:rounded-2xl" />
                  <span className="relative z-10">{post.title}</span>
                </Link>
              </h2>
              <time className="relative z-10 order-first mb-3 flex items-center text-sm text-zinc-400 pl-3.5" dateTime={post.createdAt.toISOString()}>
                <span className="absolute inset-y-0 left-0 flex items-center" aria-hidden="true">
                  <span className="h-4 w-0.5 rounded-full bg-zinc-200" />
                </span>
                {post.createdAt.toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' })}
              </time>
              <p className="relative z-10 mt-2 text-sm text-zinc-600 line-clamp-3">
                {/* プレーンテキストのみを抽出する簡易処理 */}
                {post.content.replace(/<[^>]*>?/gm, '').substring(0, 160)}...
              </p>
              <div aria-hidden="true" className="relative z-10 mt-4 flex items-center text-sm font-medium text-blue-500">
                続きを読む
                <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="ml-1 h-4 w-4 stroke-current">
                  <path d="M6.75 5.75 9.25 8l-2.5 2.25" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
