"use client";

import { useEffect, useState } from "react";

interface User {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  image: string | null;
  createdAt: string | null;
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  async function fetchUsers() {
    try {
      const res = await fetch("/api/users");
      if (!res.ok) {
        if (res.status === 403) {
          setError("管理者権限が必要です");
          return;
        }
        throw new Error("Failed to fetch users");
      }
      const data = (await res.json()) as User[];
      setUsers(data);
    } catch (err) {
      setError("ユーザーの取得に失敗しました");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleRoleChange(userId: string, newRole: string) {
    setRoleError(null);
    try {
      const res = await fetch(`/api/users/${userId}/role`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });

      if (!res.ok) {
        const errData = (await res.json()) as { error?: string };
        setRoleError(errData.error || "ロールの変更に失敗しました");
        return;
      }

      const updated = (await res.json()) as User;
      setUsers(users.map((u) => (u.id === userId ? updated : u)));
    } catch (err) {
      console.error(err);
      setRoleError("ロールの変更に失敗しました");
    }
  }

  async function handleDelete(userId: string) {
    if (deleteTarget !== userId) {
      setDeleteTarget(userId);
      setDeleteError(null);
      return;
    }

    setDeleteTarget(null);
    setDeleteError(null);

    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const errData = (await res.json()) as { error?: string };
        setDeleteError(errData.error || "削除に失敗しました");
        return;
      }

      setUsers(users.filter((u) => u.id !== userId));
    } catch (err) {
      console.error(err);
      setDeleteError("削除に失敗しました");
    }
  }

  if (loading) {
    return (
      <div className="p-8">
        <p>読み込み中...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8">
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">ユーザー管理</h1>
        <p className="text-gray-600 mt-1">
          ユーザーのロール変更・削除を行います
        </p>
      </div>

      {(roleError || deleteError) && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm">
          {roleError || deleteError}
        </div>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                ユーザー
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                メール
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                ロール
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {users.map((user) => (
              <tr key={user.id}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    {user.image ? (
                      <img
                        src={user.image}
                        alt={user.name || ""}
                        className="w-8 h-8 rounded-full mr-3"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-gray-300 mr-3 flex items-center justify-center text-gray-600 text-sm">
                        {(user.name || user.email || "?")[0].toUpperCase()}
                      </div>
                    )}
                    <span className="text-gray-900">{user.name || "-"}</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                  {user.email}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <select
                    value={user.role}
                    onChange={(e) => handleRoleChange(user.id, e.target.value)}
                    className="border border-gray-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-500"
                  >
                    <option value="admin">admin</option>
                    <option value="editor">editor</option>
                    <option value="viewer">viewer</option>
                  </select>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {deleteTarget === user.id ? (
                    <span className="inline-flex items-center gap-2">
                      <button
                        onClick={() => handleDelete(user.id)}
                        className="text-red-600 font-medium text-sm hover:text-red-800"
                      >
                        本当に削除
                      </button>
                      <button
                        onClick={() => setDeleteTarget(null)}
                        className="text-gray-400 text-sm hover:text-gray-600"
                      >
                        キャンセル
                      </button>
                    </span>
                  ) : (
                    <button
                      onClick={() => handleDelete(user.id)}
                      className="text-red-600 hover:text-red-800 text-sm"
                    >
                      削除
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {users.length === 0 && (
        <p className="text-center text-gray-500 mt-8">ユーザーがいません</p>
      )}
    </div>
  );
}
