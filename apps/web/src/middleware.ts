import { auth } from "@/auth";
import { isSetupNeeded } from "@/lib/setup-check";
import { NextResponse } from "next/server";

export default auth(async (req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;
  const isSetupPath = nextUrl.pathname.startsWith("/setup");
  const isApiPath = nextUrl.pathname.startsWith("/api");
  const isPublicFile = nextUrl.pathname.includes(".");

  // API 呼び出しや静的ファイルは無視
  if (isApiPath || isPublicFile) return null;

  // すべてのリクエストでセットアップが必要かチェック
  const setupNeeded = await isSetupNeeded();

  // セットアップが必要な場合
  if (setupNeeded) {
    if (!isSetupPath) {
      // セットアップパス以外なら /setup へリダイレクト
      return NextResponse.redirect(new URL("/setup", nextUrl));
    }
    // すでに /setup にいればそのまま
    return null;
  }

  // すでにセットアップ済みで /setup にアクセスした場合はトップへ
  if (isSetupPath) {
    return NextResponse.redirect(new URL("/", nextUrl));
  }

  return null;
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
