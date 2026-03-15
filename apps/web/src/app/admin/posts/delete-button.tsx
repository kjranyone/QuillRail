"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function DeleteButton({ postId }: { postId: string }) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const handleDelete = async () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }

    setConfirming(false);
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/posts/${postId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || "削除に失敗しました");
      }

      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "削除に失敗しました");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCancel = () => {
    setConfirming(false);
  };

  if (confirming) {
    return (
      <span className="inline-flex items-center gap-1">
        <button
          onClick={handleDelete}
          disabled={isDeleting}
          className="text-red-600 font-medium hover:text-red-800 transition-colors disabled:opacity-50 text-xs"
        >
          {isDeleting ? "削除中..." : "本当に削除"}
        </button>
        <button
          onClick={handleCancel}
          disabled={isDeleting}
          className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50 text-xs"
        >
          キャンセル
        </button>
      </span>
    );
  }

  return (
    <button
      onClick={handleDelete}
      className="text-red-600 hover:text-red-800 transition-colors disabled:opacity-50"
    >
      削除
    </button>
  );
}
