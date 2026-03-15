"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SetupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [setupSecret, setSetupSecret] = useState("");
  const [siteName, setSiteName] = useState("My Blog");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // パスワード強度の判定
  const [passwordStrength, setPasswordStrength] = useState({
    length: false,
    hasNumber: false,
    hasSpecial: false,
  });

  useEffect(() => {
    setPasswordStrength({
      length: password.length >= 12,
      hasNumber: /\d/.test(password),
      hasSpecial: /[!@#$%^&*(),.?":{}|<>]/.test(password),
    });
  }, [password]);

  const strengthCount = Object.values(passwordStrength).filter(Boolean).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("「パスワード」と「パスワード確認」の内容が一致しません");
      return;
    }

    if (password.length < 12) {
      setError("パスワードは最低12文字必要です");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, siteName, setupSecret }),
      });

      const data = (await res.json()) as {
        error?: string;
        success?: boolean;
        details?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || "セットアップに失敗しました");
      }

      router.push("/login");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "セットアップに失敗しました",
      );
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm mb-4">
          <p className="font-bold">エラーが発生しました</p>
          <p>{error}</p>
        </div>
      )}

      <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
        <label
          htmlFor="siteName"
          className="block text-sm font-bold text-gray-700 mb-1"
        >
          サイト名
        </label>
        <p className="text-xs text-gray-500 mb-2">
          ブログのタイトルになります（後で変更可能）
        </p>
        <input
          id="siteName"
          type="text"
          value={siteName}
          onChange={(e) => setSiteName(e.target.value)}
          required
          disabled={loading}
          className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-black focus:ring-2 focus:ring-zinc-500"
          placeholder="My Blog"
        />
      </div>

      <div className="border-t pt-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">管理者設定</h2>

        <div className="space-y-5">
          <div>
            <label
              htmlFor="setupSecret"
              className="block text-sm font-bold text-gray-700 mb-1"
            >
              セットアップ・パスコード
            </label>
            <p className="text-xs text-gray-500 mb-2">
              サーバーの環境変数 SETUP_SECRET に設定した合言葉を入力してください
            </p>
            <input
              id="setupSecret"
              type="password"
              value={setupSecret}
              onChange={(e) => setSetupSecret(e.target.value)}
              disabled={loading}
              className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-black focus:ring-2 focus:ring-zinc-500"
              placeholder="サーバー側の秘密鍵"
              autoComplete="off"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="name"
                className="block text-sm font-bold text-gray-700 mb-1"
              >
                ユーザー名（表示名）
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={loading}
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-black"
                placeholder="Admin"
              />
            </div>
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-bold text-gray-700 mb-1"
              >
                メールアドレス
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-black"
                placeholder="admin@example.com"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-bold text-gray-700 mb-1"
            >
              ログインパスワード
            </label>
            <p className="text-xs text-gray-500 mb-2">
              管理者としてログインするためのパスワードです
            </p>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
              className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-black"
              placeholder="••••••••"
              autoComplete="new-password"
            />

            {/* パスワード強度ヒント */}
            <div className="mt-2 space-y-1">
              <div className="flex gap-1 h-1">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className={`flex-1 rounded-full transition-colors ${i <= strengthCount
                        ? strengthCount === 1
                          ? "bg-red-400"
                          : strengthCount === 2
                            ? "bg-yellow-400"
                            : "bg-green-500"
                        : "bg-gray-200"
                      }`}
                  />
                ))}
              </div>
              <ul className="text-[10px] grid grid-cols-3 gap-1 mt-1">
                <li
                  className={
                    passwordStrength.length
                      ? "text-green-600 font-bold"
                      : "text-gray-400"
                  }
                >
                  ✓ 8文字以上
                </li>
                <li
                  className={
                    passwordStrength.hasNumber
                      ? "text-green-600 font-bold"
                      : "text-gray-400"
                  }
                >
                  ✓ 数字含む
                </li>
                <li
                  className={
                    passwordStrength.hasSpecial
                      ? "text-green-600 font-bold"
                      : "text-gray-400"
                  }
                >
                  ✓ 記号含む
                </li>
              </ul>
            </div>
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="block text-sm font-bold text-gray-700 mb-1"
            >
              パスワード確認
            </label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              disabled={loading}
              className={`w-full px-3 py-2 border rounded-md bg-white text-black ${confirmPassword && password !== confirmPassword
                  ? "border-red-500 ring-1 ring-red-500"
                  : "border-gray-300"
                }`}
              placeholder="••••••••"
              autoComplete="new-password"
            />
            {confirmPassword && password !== confirmPassword && (
              <p className="text-[10px] text-red-500 mt-1">
                パスワードが一致しません
              </p>
            )}
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 px-4 border border-transparent text-sm font-bold rounded-md text-white bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed mt-6 shadow-lg transition-all active:scale-[0.98]"
      >
        {loading ? "設定を保存中..." : "セットアップを完了してログインへ"}
      </button>
    </form>
  );
}
