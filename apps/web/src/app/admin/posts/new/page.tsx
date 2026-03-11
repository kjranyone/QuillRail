"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { TipTapEditor } from "@/components/editor";

export default function NewPostPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9\u3000-\u9fff\uf900-\ufaff]+/g, "-")
      .replace(/^-+|-+$/g, "");
  };

  const handleTitleChange = (value: string) => {
    setTitle(value);
    if (!slug || slug === generateSlug(title)) {
      setSlug(generateSlug(value));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    // カンマ区切りのタグを配列に変換
    const tagNames = tags.split(',').map(t => t.trim()).filter(t => t !== "");

    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, slug, content, status, tagNames }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || "記事の作成に失敗しました");
      }

      router.push("/admin/posts");
    } catch (err) {
      setError(err instanceof Error ? err.message : "記事の作成に失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto font-sans">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-zinc-900">新規記事作成</h1>
        <Link
          href="/admin/posts"
          className="text-zinc-500 hover:text-zinc-900 transition-colors text-sm font-medium"
        >
          ← 記事一覧に戻る
        </Link>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md mb-6 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="space-y-4">
          <div>
            <label htmlFor="title" className="block text-sm font-bold text-zinc-700 mb-1">
              タイトル
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              required
              placeholder="記事のタイトル"
              className="w-full px-4 py-3 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-500 text-xl font-bold"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="slug" className="block text-sm font-bold text-zinc-700 mb-1">
                スラッグ
              </label>
              <input
                id="slug"
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                required
                className="w-full px-3 py-2 border border-zinc-200 rounded-md focus:outline-none focus:ring-2 focus:ring-zinc-500 font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="tags" className="block text-sm font-bold text-zinc-700 mb-1">
                タグ
              </label>
              <input
                id="tags"
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="Next.js, TypeScript, AI (カンマ区切り)"
                className="w-full px-3 py-2 border border-zinc-200 rounded-md focus:outline-none focus:ring-2 focus:ring-zinc-500 text-sm"
              />
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="content" className="block text-sm font-bold text-zinc-700 mb-2">
            本文
          </label>
          <TipTapEditor content={content} onChange={setContent} />
        </div>

        <div className="flex items-center justify-between pt-6 border-t border-zinc-100">
          <div>
            <label htmlFor="status" className="sr-only">
              ステータス
            </label>
            <select
              id="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as "draft" | "published")}
              className="px-3 py-2 border border-zinc-200 rounded-md focus:outline-none focus:ring-2 focus:ring-zinc-500 text-sm bg-white"
            >
              <option value="draft">下書きとして保存</option>
              <option value="published">今すぐ公開</option>
            </select>
          </div>

          <div className="flex gap-3">
            <Link
              href="/admin/posts"
              className="px-6 py-2 text-zinc-500 hover:text-zinc-900 transition-colors text-sm font-bold"
            >
              キャンセル
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-zinc-900 text-white px-8 py-2.5 rounded-full hover:bg-zinc-800 transition-all font-bold shadow-lg shadow-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "保存中..." : status === 'published' ? "記事を公開" : "下書きを保存"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
