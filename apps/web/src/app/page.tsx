import { isSetupNeeded } from "@/lib/setup-check";
import { redirect } from "next/navigation";
import { DrizzlePostRepository } from "@/infrastructure/repositories/drizzle-post-repository";
import { PostUseCases } from "@/usecases/post/post-usecases";
import Link from "next/link";
import { getCachedThemeSettings } from "@/lib/theme";

export const dynamic = "force-dynamic";

export default async function Home() {
  // サーバーサイドでのセットアップチェック
  if (await isSetupNeeded()) {
    redirect("/setup");
  }

  const postRepository = new DrizzlePostRepository();
  const postUseCases = new PostUseCases(postRepository);
  const settings = await getCachedThemeSettings();
  
  // 最新の公開記事を5件取得
  const allPosts = await postUseCases.getAllPosts({ limit: 5 });
  const latestPosts = allPosts.filter(p => p.status === 'published');

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <header className="py-20 px-6 border-b border-zinc-100 bg-zinc-50/50">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-5xl font-extrabold text-zinc-900 tracking-tight">
            {settings.siteTitle}
          </h1>
          <p className="text-xl text-zinc-600 mt-4 max-w-xl mx-auto">
            {settings.siteDescription}
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <Link 
              href="/posts" 
              className="bg-zinc-900 text-white px-6 py-3 rounded-full font-bold hover:bg-zinc-800 transition-all shadow-lg shadow-zinc-200"
            >
              記事を読む
            </Link>
            <Link 
              href="/admin/posts" 
              className="bg-white border border-zinc-200 text-zinc-600 px-6 py-3 rounded-full font-bold hover:bg-zinc-50 transition-all"
            >
              ダッシュボード
            </Link>
          </div>
        </div>
      </header>

      {/* Latest Posts */}
      <main className="max-w-3xl mx-auto px-6 py-20">
        <h2 className="text-2xl font-bold text-zinc-900 mb-10 flex items-center gap-2">
          <span className="w-8 h-[2px] bg-zinc-900"></span>
          Latest Posts
        </h2>

        <div className="space-y-16">
          {latestPosts.length === 0 ? (
            <p className="text-zinc-500 italic">まだ投稿がありません。</p>
          ) : (
            latestPosts.map((post) => (
              <article key={post.id} className="group flex flex-col items-start">
                <time className="text-sm text-zinc-400 mb-3" dateTime={post.createdAt.toISOString()}>
                  {post.createdAt.toLocaleDateString('ja-JP')}
                </time>
                <h3 className="text-2xl font-bold text-zinc-800 group-hover:text-blue-600 transition-colors">
                  <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                </h3>
                <p className="mt-3 text-zinc-600 leading-relaxed line-clamp-2">
                  {post.content.replace(/<[^>]*>?/gm, '').substring(0, 120)}...
                </p>
                <Link href={`/posts/${post.slug}`} className="mt-4 text-sm font-bold text-zinc-900 group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                  Read More <span>→</span>
                </Link>
              </article>
            ))
          )}
        </div>

        {latestPosts.length > 0 && (
          <div className="mt-16 text-center">
            <Link href="/posts" className="text-zinc-500 hover:text-zinc-900 font-medium transition-colors border-b border-zinc-200 pb-1">
              すべての記事を見る
            </Link>
          </div>
        )}
      </main>

      {/* Simple Footer */}
      <footer className="py-12 border-t border-zinc-100 bg-zinc-50/30">
        <div className="max-w-3xl mx-auto px-6 text-center text-zinc-400 text-sm">
          <p>© {new Date().getFullYear()} {settings.siteTitle}. Built with QuillRail.</p>
        </div>
      </footer>
    </div>
  );
}
