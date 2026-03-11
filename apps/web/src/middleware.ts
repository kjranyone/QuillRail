import { auth } from "@/auth";
import { NextResponse } from "next/server";

export default auth(async (req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;
  const isAuthPage = nextUrl.pathname.startsWith("/login");
  const isAdminPage = nextUrl.pathname.startsWith("/admin");

  // 管理画面へのアクセスで未ログインの場合はログイン画面へ
  if (isAdminPage && !isLoggedIn) {
    return NextResponse.redirect(new URL("/login", nextUrl));
  }

  // ログイン済みでログイン画面へアクセスした場合は管理画面へ
  if (isAuthPage && isLoggedIn) {
    return NextResponse.redirect(new URL("/admin/posts", nextUrl));
  }

  return null;
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
