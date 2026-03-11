import { DrizzlePostRepository } from "@/infrastructure/repositories/drizzle-post-repository";
import { PostUseCases } from "@/usecases/post/post-usecases";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

interface PostPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const postRepository = new DrizzlePostRepository();
  const postUseCases = new PostUseCases(postRepository);
  const post = await postUseCases.getPostBySlug(slug);

  if (!post) {
    return { title: "Post Not Found" };
  }

  const description = post.content.replace(/<[^>]*>?/gm, '').substring(0, 160);

  return {
    title: post.title,
    description,
    openGraph: {
      title: post.title,
      description,
      type: "article",
      publishedTime: post.publishedAt?.toISOString() || post.createdAt.toISOString(),
      // 実際には動的なOGP画像生成URLを指定したい
      images: [`/api/og?title=${encodeURIComponent(post.title)}`],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
    },
  };
}

export default async function PostDetailPage({ params }: PostPageProps) {
  const { slug } = await params;
  const postRepository = new DrizzlePostRepository();
  const postUseCases = new PostUseCases(postRepository);
  const post = await postUseCases.getPostBySlug(slug);

  if (!post || post.status !== 'published') {
    notFound();
  }

  return (
    <article className="max-w-3xl mx-auto px-6 py-16">
      <header className="mb-12">
        <time 
          className="text-sm text-zinc-400 font-medium mb-4 block"
          dateTime={post.createdAt.toISOString()}
        >
          {post.createdAt.toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' })}
        </time>
        <h1 className="text-4xl sm:text-5xl font-extrabold text-zinc-900 tracking-tight leading-tight">
          {post.title}
        </h1>
      </header>

      {/* 記事本文: TipTapのHTMLをそのまま出力 */}
      <div 
        className="prose prose-zinc prose-lg max-w-none dark:prose-invert prose-headings:scroll-mt-20 prose-a:text-blue-600 prose-img:rounded-xl"
        dangerouslySetInnerHTML={{ __html: post.content }} 
      />

      <footer className="mt-16 pt-8 border-t border-zinc-100">
        <div className="flex justify-between items-center">
          <Link href="/posts" className="text-sm font-semibold text-zinc-600 hover:text-zinc-900 transition-colors flex items-center gap-2">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-4 w-4 stroke-current">
              <path d="M9.25 10.25L6.75 8l2.5-2.25" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            記事一覧に戻る
          </Link>
        </div>
      </footer>
    </article>
  );
}

// Linkコンポーネントが必要なため追加
import Link from "next/link";
