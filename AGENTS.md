# AGENTS.md — QuillRail オンボーディングガイド

## プロジェクト概要

QuillRail は pnpm + Turborepo によるモノレポ構成のブログプラットフォーム。
Web アプリは Next.js + Cloudflare Pages (D1/Workers) で動作し、E2E テストに Playwright を使用する。

## ドキュメント構造

- **`plan/`** - 実装計画・設計ドキュメント（実装前・実装中の計画）
- **`docs/`** - 完了した実装のドキュメント（実装完了後の射影）
- **`AGENTS.md`** - エージェント用オンボーディングガイド（本ファイル）

## 主要コマンド

| コマンド        | 説明                      |
| --------------- | ------------------------- |
| `pnpm dev`      | 開発サーバー起動          |
| `pnpm build`    | ビルド                    |
| `pnpm test`     | Vitest 単体テスト実行     |
| `pnpm test:e2e` | Playwright E2E テスト実行 |
| `pnpm lint`     | ESLint                    |
| `pnpm format`   | Prettier フォーマット     |

### apps/web 固有コマンド

| コマンド           | 説明                                |
| ------------------ | ----------------------------------- |
| `pnpm db:generate` | Drizzle マイグレーション生成        |
| `pnpm db:migrate`  | D1 ローカルマイグレーション適用     |
| `pnpm db:studio`   | Drizzle Studio 起動                 |
| `pnpm preview`     | Cloudflare Pages ローカルプレビュー |

## 技術スタック

- **フレームワーク**: Next.js 16 (App Router)
- **ホスティング**: Cloudflare Pages + D1 + Workers
- **ORM**: Drizzle ORM
- **認証**: NextAuth.js v5
- **API**: Hono + Zod バリデーション
- **テスト**: Vitest (単体) / Playwright (E2E)
- **パッケージ管理**: pnpm 10 + Turborepo

## ⚠️ 注意事項（スタックするコマンド）

WSL 経由のパス (`\\wsl.localhost\...`) を PowerShell で操作する場合、以下のコマンドは **ハング／スタックする可能性がある**ため使用しないこと：

- `Get-ChildItem -Recurse`（WSL パス上での再帰的ファイル列挙）
- `Get-ChildItem -Directory -Exclude ...`（WSL パス上でのフィルタ付きディレクトリ列挙）
- `ls`（WSL パス上でのディレクトリ列挙。PowerShell の `ls` は `Get-ChildItem` のエイリアスのため同様にスタックする）

### 代替手段

ディレクトリ構造の確認には以下を使うこと：

```bash
# Bash (WSL 内) で実行する場合
find . -maxdepth 3 -type d -not -path '*/node_modules/*' -not -path '*/.git/*' | sort

# または IDE の検索ツールや get_file_structure ツールを活用する
```

> **原則**: WSL ファイルシステムに対しては PowerShell のファイル操作コマンドレットを避け、Bash コマンドか IDE ツールを使用すること。
