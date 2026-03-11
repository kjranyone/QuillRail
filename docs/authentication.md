# 認証 (Authentication)

QuillRailは複数の認証方式をサポートしており、環境変数で簡単に切り替えられます。

## 初期セットアップ

初回起動時、ユーザーが存在しない場合は自動的にセットアップ画面（`/setup`）が表示されます。

### セットアップ手順

1. アプリケーション起動後、`/setup` に自動リダイレクト
2. 以下の情報を入力:
   - **サイト名**: ブログの名前
   - **表示名**: 管理者の表示名
   - **メールアドレス**: ログイン用メールアドレス
   - **パスワード**: 8文字以上
3. 「セットアップ完了」をクリック
4. ログイン画面にリダイレクト

### セットアップ完了後

- 入力した情報で管理者アカウントが作成されます
- ロールは自動的に `admin` に設定されます
- 以降、`/setup` にはアクセスできなくなります

### API エンドポイント

- `GET /api/setup`: セットアップが必要かどうかを確認
- `POST /api/setup`: セットアップを実行（管理者アカウント作成）

## 認証方式

| 方式                 | 環境変数         | 説明                                       | ユースケース             |
| -------------------- | ---------------- | ------------------------------------------ | ------------------------ |
| **管理者パスワード** | `admin-password` | `.env`で設定した単一管理者アカウント       | 個人ブログ、開発環境     |
| **Email + Password** | `credentials`    | データベースに保存されたユーザーアカウント | チーム運用、複数ユーザー |
| **GitHub OAuth**     | `github`         | GitHubアカウントでログイン                 | 開発者向けブログ         |

## 設定方法

### 環境変数

```bash
# 認証方式の選択 (必須)
AUTH_PROVIDER=admin-password  # または credentials, github

# シークレットキー (必須)
AUTH_SECRET=your-random-secret-key

# 管理者パスワード認証用 (AUTH_PROVIDER=admin-password の場合)
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your-secure-password

# Email+Password認証用 (AUTH_PROVIDER=credentials の場合)
# ユーザーはデータベースで管理されます

# GitHub OAuth用 (AUTH_PROVIDER=github の場合)
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret
```

### AUTH_SECRETの生成

```bash
openssl rand -base64 32
```

## 各認証方式の詳細

### 1. 管理者パスワード (`admin-password`)

最もシンプルな方式。`.env`で設定した単一の管理者アカウントでログインします。

**メリット**:

- 設定が簡単
- 外部サービス不要
- 開発環境に最適

**設定**:

```bash
AUTH_PROVIDER=admin-password
ADMIN_EMAIL=admin@localhost
ADMIN_PASSWORD=admin
```

**初回ログイン時**:

- 初回ログインで自動的にadminユーザーが作成されます
- ロールは自動的に`admin`に設定されます

### 2. Email + Password (`credentials`)

データベースで管理されたユーザーアカウントでログインします。

**メリット**:

- 複数ユーザー対応
- ロールベースのアクセス制御
- 外部OAuth不要

**注意**:

- パスワードはハッシュ化して保存する必要があります
- 現在はシンプルな実装（本番環境ではbcrypt等の使用を推奨）

### 3. GitHub OAuth (`github`)

GitHubアカウントでログインします。

**メリット**:

- パスワード管理不要
- セキュア

**設定**:

1. https://github.com/settings/developers でOAuth Appを作成
2. Authorization callback URL: `https://your-domain/api/auth/callback/github`
3. Client IDとClient Secretを`.env`に設定

## ログインページ

デフォルトのログインページ: `/login`

カスタマイズする場合は `apps/web/src/app/login/page.tsx` を編集してください。

## ロールと権限

| ロール   | 権限                                         |
| -------- | -------------------------------------------- |
| `admin`  | 全機能へのアクセス、ユーザー管理、インポート |
| `editor` | 記事の作成・編集・削除                       |
| `viewer` | 読み取りのみ                                 |

## ログアウト

- 管理画面のサイドバーから「ログアウト」
- または `/api/auth/signout` にアクセス

## 関連ファイル

- 認証設定: `apps/web/src/auth.ts`
- ログインページ: `apps/web/src/app/login/page.tsx`
- 認可ミドルウェア: `apps/web/src/lib/auth-middleware.ts`
- ユーザースキーマ: `apps/web/src/db/schema.ts`
