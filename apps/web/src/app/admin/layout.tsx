import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { signOutAction } from "./actions";
import { db } from "@/db";
import { users } from "@/db/schema";
import { count } from "drizzle-orm";
import { cache } from "react";

export const dynamic = "force-dynamic";

const getUserCount = cache(async () => {
  const [result] = await db.select({ count: count() }).from(users);
  return result.count;
});

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const userCount = await getUserCount();

  if (userCount.count === 0) {
    redirect("/setup");
  }

  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const user = session.user as {
    id: string;
    name?: string | null;
    email?: string | null;
    role: string;
  };
  const isAdmin = user.role === "admin";
  const isEditor = user.role === "editor" || isAdmin;
  const canManageUsers = isAdmin;

  if (!isEditor) {
    redirect("/");
  }

  return (
    <div className="min-h-screen flex bg-gray-50 font-sans">
      <aside className="w-64 bg-zinc-900 text-white flex flex-col">
        <div className="px-6 py-5 border-b border-zinc-700">
          <Link
            href="/admin/posts"
            className="text-xl font-bold tracking-tight"
          >
            QuillRail
          </Link>
          <p className="text-xs text-zinc-400 mt-1">管理パネル</p>
          <p className="text-xs text-zinc-500 mt-2">
            {user.name || user.email} ({user.role})
          </p>
        </div>
        <nav className="flex-1 px-4 py-6 space-y-1">
          <NavItem href="/admin/posts" icon="📝" label="記事管理" />
          {canManageUsers && (
            <NavItem href="/admin/users" icon="👥" label="ユーザー管理" />
          )}
          <NavItem href="/admin/theme" icon="🎨" label="テーマ編集" />
          <NavItem href="/admin/author" icon="👤" label="Author設定" />
          {isAdmin && (
            <NavItem
              href="/admin/import"
              icon="📥"
              label="WordPressインポート"
            />
          )}
          <NavItem href="/admin/settings" icon="⚙️" label="サイト設定" />
        </nav>
        <div className="px-4 py-4 border-t border-zinc-700 space-y-2">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors"
          >
            ← サイトに戻る
          </Link>
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors w-full"
            >
              🚪 ログアウト
            </button>
          </form>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}

function NavItem({
  href,
  icon,
  label,
}: {
  href: string;
  icon: string;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
    >
      <span>{icon}</span>
      <span>{label}</span>
    </Link>
  );
}
