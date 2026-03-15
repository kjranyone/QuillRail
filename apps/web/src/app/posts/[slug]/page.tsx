import { notFound } from "next/navigation";
import { cache } from "react";
import { sanitizeHtml, stripHtml } from "@/lib/sanitize";
import { useCases } from "@/lib/usecases";
import type { Metadata } from "next";
import Link from "next/link";

export const dynamic = "force-dynamic";

interface PostPageProps {
  params: Promise<{ slug: string }>;
}

const getPostData = cache(async (slug: string) => {
  return useCases.post.getPostBySlug(slug);
});

const getRelatedPosts = cache(async (postId: string, limit: number) => {
  return useCases.post.getRelatedPosts(postId, limit);
});

export async function generateMetadata({
  params,
}: PostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostData(slug);

  if (!post) {
    return { title: "Post Not Found" };
  }

  const description = (await stripHtml(post.content)).substring(0, 160);

  return {
    title: post.title,
    description,
    openGraph: {
      title: post.title,
      description,
      type: "article",
      publishedTime:
        post.publishedAt?.toISOString() || post.createdAt.toISOString(),
      images: [
        `/api/og?title=${encodeURIComponent(post.title.substring(0, 100))}`,
      ],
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
  const post = await getPostData(slug);

  if (!post || post.status !== "published") {
    notFound();
  }

  const safeContent = await sanitizeHtml(post.content);
  const relatedPosts = await getRelatedPosts(post.id, 3);

  return (
    <div className="bg-white min-h-screen">
      <article className="max-w-3xl mx-auto px-6 py-16">
        <header className="mb-12">
          <div className="flex items-center gap-3 mb-4">
            <time
              className="text-sm text-zinc-400 font-medium"
              dateTime={post.createdAt.toISOString()}
            >
              {post.createdAt.toLocaleDateString("ja-JP", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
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
          <h1 className="text-4xl sm:text-5xl font-extrabold text-zinc-900 tracking-tight leading-tight">
            {post.title}
          </h1>
        </header>

        <div
          className="prose prose-zinc prose-lg max-w-none dark:prose-invert prose-headings:scroll-mt-20 prose-a:text-blue-600 prose-img:rounded-xl"
          dangerouslySetInnerHTML={{ __html: safeContent }}
        />

        {relatedPosts.length > 0 && (
          <section className="mt-20 pt-10 border-t border-zinc-100">
            <h2 className="text-xl font-bold text-zinc-900 mb-8 flex items-center gap-2">
              <span className="w-1 h-6 bg-zinc-900 rounded-full"></span>
              関連記事
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {relatedPosts.map((related) => (
                <Link
                  key={related.id}
                  href={`/posts/${related.slug}`}
                  className="group block"
                >
                  <time
                    className="text-[10px] text-zinc-400 block mb-2"
                    dateTime={related.createdAt.toISOString()}
                  >
                    {related.createdAt.toLocaleDateString("ja-JP")}
                  </time>
                  <h3 className="text-sm font-bold text-zinc-800 group-hover:text-blue-600 transition-colors line-clamp-2">
                    {related.title}
                  </h3>
                </Link>
              ))}
            </div>
          </section>
        )}

        <footer className="mt-16 pt-8 border-t border-zinc-100">
          <div className="flex justify-between items-center">
            <Link
              href="/posts"
              className="text-sm font-semibold text-zinc-600 hover:text-zinc-900 transition-colors flex items-center gap-2"
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className="h-4 w-4 stroke-current"
              >
                <path
                  d="M9.25 10.25L6.75 8l2.5-2.25"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              記事一覧に戻る
            </Link>
          </div>
        </footer>
      </article>
    </div>
  );
}
