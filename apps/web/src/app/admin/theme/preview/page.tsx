"use client";

import { useEffect, useState } from "react";

export default function ThemePreviewPage() {
  const [themeVars, setThemeVars] = useState<Record<string, string>>({});

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      // Security: Always verify origin
      if (event.origin !== window.location.origin) {
        console.warn("Received message from unknown origin:", event.origin);
        return;
      }

      if (event.data?.type === "theme-preview-update") {
        const rawVars = event.data.cssVariables as Record<string, string>;
        const safeVars: Record<string, string> = {};

        // Basic sanitization: only allow values that don't contain risky characters
        // Valid values are typically hex codes, font names, or sizes.
        for (const [key, value] of Object.entries(rawVars)) {
          if (typeof value === "string" && !/[;{}]/.test(value)) {
            safeVars[key] = value;
          }
        }

        setThemeVars(safeVars);
      }
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  const styleTag =
    Object.entries(themeVars).length > 0
      ? `:root { ${Object.entries(themeVars)
          .map(([k, v]) => `${k}: ${v}`)
          .join("; ")} }`
      : "";

  return (
    <>
      {styleTag && <style dangerouslySetInnerHTML={{ __html: styleTag }} />}
      <div
        lang="ja"
        style={{
          background: "var(--theme-background, #ffffff)",
          color: "var(--theme-foreground, #171717)",
          fontFamily: "var(--theme-font-family, Geist, sans-serif)",
          fontSize: "var(--theme-font-size, 16px)",
          lineHeight: "var(--theme-line-height, 1.75)",
          margin: 0,
          padding: 0,
        }}
      >
        {/* Header */}
        <header
          style={{
            borderBottom: "1px solid var(--theme-muted, #f4f4f5)",
            padding: "16px 24px",
            maxWidth: "var(--theme-max-width, 768px)",
            margin: "0 auto",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <h1
              style={{
                fontSize: "1.5rem",
                fontWeight: 700,
                color: "var(--theme-primary, #18181b)",
                fontFamily:
                  "var(--theme-heading-font-family, Geist, sans-serif)",
                margin: 0,
              }}
            >
              QuillRail
            </h1>
            <nav style={{ display: "flex", gap: "24px" }}>
              <span
                style={{
                  color: "var(--theme-accent, #3b82f6)",
                  cursor: "pointer",
                }}
              >
                ホーム
              </span>
              <span
                style={{
                  color: "var(--theme-foreground, #171717)",
                  cursor: "pointer",
                }}
              >
                記事一覧
              </span>
              <span
                style={{
                  color: "var(--theme-foreground, #171717)",
                  cursor: "pointer",
                }}
              >
                このブログについて
              </span>
            </nav>
          </div>
        </header>

        {/* Main */}
        <main
          style={{
            maxWidth: "var(--theme-max-width, 768px)",
            margin: "0 auto",
            padding: "48px 24px",
          }}
        >
          {/* Hero */}
          <section style={{ marginBottom: "48px" }}>
            <h2
              style={{
                fontSize: "2.25rem",
                fontWeight: 700,
                color: "var(--theme-primary, #18181b)",
                fontFamily:
                  "var(--theme-heading-font-family, Geist, sans-serif)",
                marginBottom: "16px",
                lineHeight: 1.3,
              }}
            >
              モダンなブログエディタで、
              <br />
              あなたの言葉を世界へ
            </h2>
            <p
              style={{
                color: "var(--theme-foreground, #171717)",
                opacity: 0.7,
                fontSize: "1.125rem",
              }}
            >
              QuillRail はエッジで動作する次世代ブログプラットフォームです。
            </p>
          </section>

          {/* Sample post cards */}
          <section>
            <h3
              style={{
                fontSize: "1.25rem",
                fontWeight: 600,
                color: "var(--theme-primary, #18181b)",
                fontFamily:
                  "var(--theme-heading-font-family, Geist, sans-serif)",
                marginBottom: "24px",
              }}
            >
              最新の記事
            </h3>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "24px" }}
            >
              {[
                {
                  title: "Next.js 16 の新機能まとめ",
                  date: "2026-03-01",
                  excerpt:
                    "React Server Components の改善、Turbopack の安定化、新しい Image コンポーネントなど、Next.js 16 の注目機能を紹介します。",
                },
                {
                  title: "Cloudflare D1 で始めるエッジデータベース",
                  date: "2026-02-25",
                  excerpt:
                    "サーバーレス環境で SQLite を使う Cloudflare D1 の基本的な使い方と、Drizzle ORM との連携方法について解説します。",
                },
                {
                  title: "TipTap エディタのカスタム拡張開発ガイド",
                  date: "2026-02-20",
                  excerpt:
                    "ヘッドレスエディタ TipTap を使って、独自の Markdown 拡張やカスタムノードを作成する方法を学びます。",
                },
              ].map((post) => (
                <article
                  key={post.title}
                  style={{
                    padding: "24px",
                    border: "1px solid var(--theme-muted, #f4f4f5)",
                    borderRadius: "8px",
                    background: "var(--theme-background, #ffffff)",
                  }}
                >
                  <h4
                    style={{
                      fontSize: "1.125rem",
                      fontWeight: 600,
                      color: "var(--theme-accent, #3b82f6)",
                      fontFamily:
                        "var(--theme-heading-font-family, Geist, sans-serif)",
                      marginBottom: "8px",
                      cursor: "pointer",
                    }}
                  >
                    {post.title}
                  </h4>
                  <time
                    style={{
                      fontSize: "0.875rem",
                      color: "var(--theme-foreground, #171717)",
                      opacity: 0.5,
                    }}
                  >
                    {post.date}
                  </time>
                  <p
                    style={{
                      marginTop: "12px",
                      color: "var(--theme-foreground, #171717)",
                      opacity: 0.8,
                    }}
                  >
                    {post.excerpt}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer
          style={{
            borderTop: "1px solid var(--theme-muted, #f4f4f5)",
            padding: "24px",
            textAlign: "center",
            maxWidth: "var(--theme-max-width, 768px)",
            margin: "48px auto 0",
          }}
        >
          <p
            style={{
              fontSize: "0.875rem",
              color: "var(--theme-foreground, #171717)",
              opacity: 0.5,
            }}
          >
            © 2026 QuillRail. Powered by Next.js & Cloudflare.
          </p>
        </footer>
      </div>
    </>
  );
}
