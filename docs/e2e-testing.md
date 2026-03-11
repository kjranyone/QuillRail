# E2E テスティングフレームワーク設計

QuillRail では、Playwright を使用して全機能の E2E (End-to-End) テストを担保します。

## 構成

E2E テストは `apps/e2e` ディレクトリに分離されており、アプリケーションコードとは独立して管理されています。これにより、将来的に複数のアプリ（web, admin, mobile 等）が増えた場合でも、一箇所で統合的な E2E テストを実行できます。

## ディレクトリ構造

```
apps/e2e/
├── playwright.config.ts  # Playwright の設定
├── package.json          # E2E 用の依存関係
├── tests/                # テストファイル
│   ├── auth.setup.ts     # 認証のセットアップ
│   ├── landing-page.spec.ts  # 公開ページのテスト
│   └── admin-posts.spec.ts   # 管理画面のテスト
└── playwright/
    └── .auth/            # 認証状態の保存先（gitignore 推奨）
```

## 認証のハンドリング

NextAuth.js (Auth.js) を使用しているため、テスト実行前に認証状態を作成し、`storageState` を用いて各テスト間で共有します。

1. `tests/auth.setup.ts` でログイン処理を実行。
2. 認証後の Cookie 等の状態を `playwright/.auth/user.json` に保存。
3. 各テストで `test.use({ storageState: '...' })` を指定して、ログイン済み状態で開始。

※ 現在はプレースホルダーとなっており、実際の OAuth フローや開発用のモックログインに合わせて実装を調整する必要があります。

## テストの実行

モノレポのルートディレクトリから以下のコマンドを実行できます。

```bash
# すべての E2E テストを実行
npm run test:e2e

# UI モードで実行（デバッグに便利）
npx turbo test:ui --filter=e2e

# Playwright Codegen を使用してテストを作成
npx turbo codegen --filter=e2e
```

## 環境の切り替え

`BASE_URL` 環境変数を指定することで、ローカル、プレビュー、本番環境に対してテストを実行できます。

```bash
# プレビュー環境に対して実行
BASE_URL=https://preview.quillrail.pages.dev npm run test:e2e
```

## 今後の拡張

- **DB シード**: テスト実行前に Drizzle を使用してテストデータを投入する仕組みの導入。
- **CI 連携**: GitHub Actions でデプロイ後に自動的に E2E テストを実行するパイプラインの構築。
- **視覚的回帰テスト**: Playwright の `screenshot` 機能を用いた UI 崩れの検知。
