# QuillRail 設計仕様書 (v0.1)

WordPressの代替となる、モダンなブログエディタおよび配信プラットフォームの設計ドキュメントです。

## 1. コンセプト

- **開発者体験 (DX) の最大化**: TypeScriptによる型安全な開発環境、高速なビルドとデプロイ。
- **パフォーマンスとエッジ**: Cloudflare Pages/Workersを活用した、低レイテンシかつスケーラブルなSSR/ISR。
- **編集体験**: Markdownベースでありつつ、リッチなプレビューとプラグイン拡張が可能なエディタ。

## 2. 技術スタック

| カテゴリ           | 選定技術                    | 理由                                                                                                                                                                                 |
| :----------------- | :-------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend**       | Next.js 15 (App Router)     | React Server Components (RSC) によるSSR/Streaming、SEOへの強み。                                                                                                                     |
| **API Framework**  | Hono                        | Edge Runtimeに最適化された軽量・高速なルーティング。Next.js Route Handlersの制限（ミドルウェアの柔軟性や複雑なルーティングの弱さ）を補完し、OpenAPI連携やZodバリデーションを簡便化。 |
| **Authentication** | Auth.js (NextAuth.js v5)    | Edge互換、Drizzle連携。OAuth (Google/GitHub) 認証の簡便さ。                                                                                                                          |
| **Database/ORM**   | Cloudflare D1 + Drizzle ORM | Cloudflare Workersとネイティブ統合、SQLiteベースのサーバーレスDB、型安全なSQL/Schema。                                                                                               |
| **Editor**         | TipTap (Lexical候補)        | Headlessエディタであり、Markdown拡張や画像埋め込みのカスタマイズ性が非常に高い。                                                                                                     |
| **Styling**        | Tailwind CSS v4             | 設定不要で高速なスタイリング。                                                                                                                                                       |
| **Deployment**     | Cloudflare Pages            | Edge実行、Preview環境、コスト効率、Next.js (Edge Runtime) への対応。                                                                                                                 |

## 3. アーキテクチャ構成

### 3.0 Next.js 単体で成立するか？

**結論: Next.js 単体では成立しない。** 本プロジェクトは Next.js をフロントエンドおよびホスティングの骨格として使用しつつ、以下の外部コンポーネントに依存しています。

#### Next.js が担う役割

- **UI レンダリング**: App Router による SSR / RSC / Streaming。
- **ルーティングのエントリポイント**: `src/app/api/[[...route]]/route.ts` が Hono への橋渡し（`hono/vercel` の `handle`）。
- **認証のエントリポイント**: `src/app/api/auth/[...nextauth]/route.ts` が Auth.js への橋渡し。
- **静動アセット・SEO**: `next/font`, メタデータ, OGP 生成。

#### Next.js だけでは足りない理由

| コンポーネント            | 役割                                                                           | Next.js 単体で代替可能か                                                                                                                                    |
| :------------------------ | :----------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Hono**                  | API ルーティング、Zod バリデーション、ミドルウェア、プラグインシステムのホスト | ❌ Next.js Route Handlers でも基本的な API は作れるが、ミドルウェアチェーン・プラグインによるルート動的追加・OpenAPI 連携など高度なルーティング機能が不足。 |
| **Drizzle ORM + D1**      | データ永続化、型安全なクエリ                                                   | ❌ データベースは外部サービスであり、Next.js には DB 機能がない。                                                                                           |
| **Auth.js (NextAuth v5)** | 多様な認証方式、セッション管理                                                 | ❌ 認証ロジック自体は Next.js に含まれない。詳細は [認証 (Authentication)](authentication.md) を参照。                                                      |
| **Cloudflare Pages / R2** | エッジデプロイ、メディアストレージ                                             | ❌ デプロイ先・ストレージは Next.js の範囲外。`@cloudflare/next-on-pages` で変換が必要。                                                                    |

#### コンポーネント間の依存関係

```
[Browser]
    │
    ▼
[Next.js App Router]  ──── SSR/RSC ────▶  [React Components]
    │
    ├── /api/auth/*  ──▶  [Auth.js]  ──▶  [Drizzle + D1]
    │
    └── /api/*       ──▶  [Hono]
                            │
                            ├── Middleware (認可, バリデーション)
                            ├── Plugin System (hooks, filters)
                            └── DB Access ──▶  [Drizzle + D1]
```

> **設計判断**: Next.js の Route Handlers は単純な CRUD には十分だが、QuillRail が目指す「WordPress 的なプラグイン拡張性」を実現するには、Hono のようなフル機能のルーティングフレームワークが必要と判断した。Hono は Edge Runtime に最適化されており、Cloudflare Pages 上で Next.js と共存できる点も選定理由である。

### 3.1 デプロイ構成 (Cloudflare Pages)

Next.js アプリケーション全体を `next-on-pages` を用いて Cloudflare Pages にデプロイします。

- **App Router**: UIのレンダリング、SEO用メタデータ、RSC。
- **API (Hono)**: `src/app/api/[[...route]]/route.ts` に Hono をマウントし、すべてのAPIリクエストをハンドル。
  - Zodバリデーション、ミドルウェア（認可、レート制限）を一括管理。
- **Edge Runtime**: すべてのAPIとSSRページは `runtime = 'edge'` で動作させ、低レイテンシを実現。

### 3.2 データベース (Cloudflare D1)

- Drizzle ORM を使用し、Cloudflare D1 (SQLite) に接続。
- `getRequestContext()` 経由で D1 バインディングを取得し、エッジ環境で低レイテンシにクエリ実行。
- ローカル開発時は `wrangler pages dev` で D1 ローカルを使用。

## 4. データモデル設計 (Drizzle)

詳細は [データモデル設計 (Data Model)](data-model.md) を参照してください。

## 5. API 設計 (Hono)

詳細は [API 設計 (API Design)](api-design.md) を参照してください。

## 6. エディタ設計 (TipTap)

- **Markdown対応**: `StarterKit` ＋ `Markdown` 拡張（`tiptap-markdown`）。Markdownでの入出力に対応。
- **拡張機能**:
  - `CodeBlockLowlight`: シンタックスハイライト。
  - `Image`: R2アップロード連動のカスタムプラグイン。
  - `Table`: 表組み対応。
- **プレビュー**: 編集画面内でスタイルを当てたリッチプレビュー。

## 7. プラグインシステム (Hook & Filter)

詳細は [プラグインシステム (Plugin System)](plugin-system.md) を参照してください。

### 7.3 主要な拡張ポイント

- `post:before_create`: 記事保存前のデータ加工。
- `post:after_create`: 記事保存後の外部連携（通知など）。
- `posts:list`: 記事一覧取得時のフィルタリング。
- `setup`: Hono インスタンスへのカスタムルート追加。
- `import:wordpress`: (将来計画) インポート処理の拡張。

現在実装されているプラグイン例：

- `wordpress-import-plugin`: WordPress (WXR) XMLファイルをパースして記事とメディアを一括インポート。R2への画像保存とURL置換に対応。

## 8. Cloudflare 特有の考慮事項

- **Environment Variables**: `wrangler.toml` または Cloudflare Dashboard で管理。
- **Caching**: `next/cache` (revalidate) を活用し、記事更新時に Cloudflare のキャッシュをパージ。
- **R2 Storage**: 画像メディアの保存先として R2 を採用。WordPressインポート時の画像保存、エディタからの直接アップロードに対応。

## 9. 開発ロードマップ

1.  **フェーズ1: 基盤構築**
    - プロジェクト初期化、Hono統合、Drizzle接続、Auth.js設定、Cloudflareデプロイスクリプト。
2.  **フェーズ2: コンテンツ管理 (CMSコア) (Done)**
    - 記事のCRUD API実装、Drizzleスキーマ確定、管理画面プロトタイプ、スラグ自動生成プラグイン。
3.  **フェーズ3: 認証・認可 (Done)**
    - GitHub ログイン、ロールベースのアクセス制御 (Middlewareによる保護)。
4.  **フェーズ4: エディタ実装 (Done)**
    - TipTapによるエディタUIの基本実装、Markdown拡張対応。
5.  **フェーズ5: メディア管理**
    - Cloudflare R2 への画像アップロード機能。
6.  **フェーズ6: 配信最適化**
    - SEOメタデータ、OGP生成、ISR/キャッシュパージの実装。
    - デプロイパイプライン (GitHub Actions -> CF Pages)。

7.  **フェーズ7: 拡張機能と移行**
    - WordPress (WXR) インポート機能（記事＋メディア）。
    - 外部サービス連携（Zapier, Webhooks）。
    - テーマシステム（マルチテーマ対応）。

## 10. 未実装・改善項目

| 項目         | 状態        | 説明                                              |
| ------------ | ----------- | ------------------------------------------------- |
| R2ストレージ | ✅ 完了     | 画像アップロード、WordPressメディアインポート対応 |
| E2Eテスト    | 🚧 部分実装 | テストケース拡充済み、まだスケルトン部分あり      |

## 11. セキュリティ改善計画

詳細は [セキュリティ (Security)](security.md) を参照してください。

### 高優先度

- **Rate Limiting**: API乱用防止、DoS攻撃対策（未実装）
- **入力サニタイゼーション**: XSS防止（未実装）
- **監査ログ**: セキュリティイベント追跡（未実装）

### 中優先度

- **ページネーション**: 大量データの効率的な取得（未実装）
- **標準化されたエラーレスポンス**: APIエラーの一貫した形式（未実装）
- **テストカバレッジ向上**: リポジトリ、API統合テストの追加（部分実装）
