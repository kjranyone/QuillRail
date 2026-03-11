"use client";

import { useState, useEffect } from "react";

interface AuthorProfile {
  displayName: string | null;
  bio: string | null;
  websiteUrl: string | null;
  socialLinks: {
    twitter?: string;
    github?: string;
    instagram?: string;
  } | null;
  image: string | null;
  name: string | null;
  email: string | null;
}

export default function AuthorSettingsPage() {
  const [profile, setProfile] = useState<AuthorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Form state
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [twitter, setTwitter] = useState("");
  const [github, setGithub] = useState("");
  const [instagram, setInstagram] = useState("");

  useEffect(() => {
    fetchProfile();
  }, []);

  async function fetchProfile() {
    try {
      const res = await fetch("/api/author/profile");
      if (!res.ok) throw new Error("プロフィールの取得に失敗しました");
      const data: AuthorProfile = await res.json();
      setProfile(data);
      setDisplayName(data.displayName ?? "");
      setBio(data.bio ?? "");
      setWebsiteUrl(data.websiteUrl ?? "");
      setImageUrl(data.image ?? "");
      setTwitter(data.socialLinks?.twitter ?? "");
      setGithub(data.socialLinks?.github ?? "");
      setInstagram(data.socialLinks?.instagram ?? "");
    } catch {
      setMessage({
        type: "error",
        text: "プロフィールの読み込みに失敗しました。ログインしてください。",
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const body = {
        displayName: displayName || null,
        bio: bio || null,
        websiteUrl: websiteUrl || "",
        image: imageUrl || "",
        socialLinks: {
          ...(twitter && { twitter }),
          ...(github && { github }),
          ...(instagram && { instagram }),
        },
      };

      const res = await fetch("/api/author/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error || "保存に失敗しました");
      }

      const updated: AuthorProfile = await res.json();
      setProfile(updated);
      setMessage({ type: "success", text: "プロフィールを保存しました" });
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "保存に失敗しました";
      setMessage({ type: "error", text: errorMessage });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="p-8 max-w-2xl mx-auto">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          <div className="space-y-3 mt-8">
            <div className="h-10 bg-gray-200 rounded"></div>
            <div className="h-10 bg-gray-200 rounded"></div>
            <div className="h-24 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Author設定</h1>
        <p className="text-sm text-gray-500 mt-1">
          ブログに表示される著者プロフィールを設定します
        </p>
      </div>

      {message && (
        <div
          className={`mb-6 px-4 py-3 rounded-md text-sm ${
            message.type === "success"
              ? "bg-green-50 text-green-800 border border-green-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="bg-white border rounded-lg p-6 space-y-5">
          <h2 className="text-lg font-semibold text-gray-900 border-b pb-3">
            基本情報
          </h2>

          {profile?.email && (
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">
                メールアドレス
              </label>
              <p className="text-sm text-gray-500 bg-gray-50 px-3 py-2 rounded-md">
                {profile.email}
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="displayName"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              表示名
            </label>
            <input
              id="displayName"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={profile?.name ?? "表示名を入力"}
              maxLength={100}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:border-transparent text-sm"
            />
            <p className="text-xs text-gray-400 mt-1">
              未設定の場合、アカウント名「{profile?.name}」が使用されます
            </p>
          </div>

          <div>
            <label
              htmlFor="bio"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              自己紹介
            </label>
            <textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="あなたについて簡単に紹介してください"
              maxLength={500}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:border-transparent text-sm resize-vertical"
            />
            <p className="text-xs text-gray-400 mt-1">{bio.length}/500文字</p>
          </div>

          <div>
            <label
              htmlFor="imageUrl"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              プロフィール画像URL
            </label>
            <input
              id="imageUrl"
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://example.com/avatar.png"
              maxLength={500}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:border-transparent text-sm"
            />
            {imageUrl && (
              <div className="mt-2">
                <img
                  src={imageUrl}
                  alt="プレビュー"
                  className="w-16 h-16 rounded-full object-cover border border-gray-200"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Links */}
        <div className="bg-white border rounded-lg p-6 space-y-5">
          <h2 className="text-lg font-semibold text-gray-900 border-b pb-3">
            リンク
          </h2>

          <div>
            <label
              htmlFor="websiteUrl"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              ウェブサイト
            </label>
            <input
              id="websiteUrl"
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://yoursite.com"
              maxLength={200}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:border-transparent text-sm"
            />
          </div>
        </div>

        {/* Social Links */}
        <div className="bg-white border rounded-lg p-6 space-y-5">
          <h2 className="text-lg font-semibold text-gray-900 border-b pb-3">
            SNSリンク
          </h2>

          <div>
            <label
              htmlFor="twitter"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              𝕏 (Twitter)
            </label>
            <input
              id="twitter"
              type="text"
              value={twitter}
              onChange={(e) => setTwitter(e.target.value)}
              placeholder="https://x.com/username"
              maxLength={200}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:border-transparent text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="github"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              GitHub
            </label>
            <input
              id="github"
              type="text"
              value={github}
              onChange={(e) => setGithub(e.target.value)}
              placeholder="https://github.com/username"
              maxLength={200}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:border-transparent text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="instagram"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Instagram
            </label>
            <input
              id="instagram"
              type="text"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="https://instagram.com/username"
              maxLength={200}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:border-transparent text-sm"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="bg-zinc-900 text-white px-6 py-2.5 rounded-md hover:bg-zinc-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
          >
            {saving ? "保存中..." : "保存する"}
          </button>
        </div>
      </form>
    </div>
  );
}
