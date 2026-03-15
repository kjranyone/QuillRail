"use client";

import { useState } from "react";
import { useEffect } from "react";

interface UserOption {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export default function ImportPage() {
  const [file, setFile] = useState<File | null>(null);
  const [authorId, setAuthorId] = useState("");
  const [importing, setImporting] = useState(false);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/users", { credentials: "include" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch users");
        return res.json();
      })
      .then((data) => {
        setUsers(data as UserOption[]);
      })
      .catch(() => {
        // use text input as fallback
      })
      .finally(() => {
        setUsersLoading(false);
      });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !authorId) return;

    setImporting(true);
    setMessage(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("authorId", authorId);

      const res = await fetch("/api/import/wordpress", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error || "インポートに失敗しました");
      }

      const data = (await res.json()) as { message: string };
      setMessage({ type: "success", text: data.message });
      setFile(null);
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "インポートに失敗しました";
      setMessage({ type: "error", text: errorMessage });
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          WordPressインポート
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          WordPress のエクスポートファイル (WXR/XML)
          から記事を一括インポートします
        </p>
      </div>

      {message && (
        <div
          className={`mb-6 px-4 py-3 rounded-md text-sm ${message.type === "success"
              ? "bg-green-50 text-green-800 border border-green-200"
              : "bg-red-50 text-red-800 border border-red-200"
            }`}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white border rounded-lg p-6 space-y-5">
          <h2 className="text-lg font-semibold text-gray-900 border-b pb-3">
            インポート設定
          </h2>

          <div>
            <label
              htmlFor="authorId"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              インポート先の著者
            </label>
            {users.length > 0 && !usersLoading ? (
              <select
                id="authorId"
                value={authorId}
                onChange={(e) => setAuthorId(e.target.value)}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:border-transparent text-sm"
              >
                <option value="">著者を選択してください</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name || user.email} ({user.role})
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="authorId"
                type="text"
                value={authorId}
                onChange={(e) => setAuthorId(e.target.value)}
                placeholder="著者IDを入力"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:border-transparent text-sm"
              />
            )}
            <p className="text-xs text-gray-400 mt-1">
              インポートされた記事はこの著者に紐付けられます
            </p>
          </div>

          <div>
            <label
              htmlFor="wxrFile"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              WXR ファイル (.xml)
            </label>
            <input
              id="wxrFile"
              type="file"
              accept=".xml"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:border-transparent text-sm file:mr-4 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-zinc-100 file:text-zinc-700 hover:file:bg-zinc-200"
            />
            <p className="text-xs text-gray-400 mt-1">
              WordPress の「ツール → エクスポート」で出力した XML
              ファイルを選択してください
            </p>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={importing || !file || !authorId}
            className="bg-zinc-900 text-white px-6 py-2.5 rounded-md hover:bg-zinc-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
          >
            {importing ? "インポート中..." : "インポート実行"}
          </button>
        </div>
      </form>
    </div>
  );
}
