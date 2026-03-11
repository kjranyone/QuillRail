# データモデル設計 (Data Model)

Drizzle ORM を使用して Cloudflare D1 (SQLite) 上に構築されるデータベーススキーマです。

## テーブル構成

### 1. ユーザー管理 (Auth.js 準拠)

- **users**: ユーザー情報
  - `id`: UUID (Primary Key)
  - `name`: 表示名
  - `email`: メールアドレス (Unique)
  - `emailVerified`: メール確認日時
  - `image`: アバターURL
  - `role`: ロール (`admin`, `editor`, `viewer`)
  - `createdAt`: 作成日時

- **accounts**: OAuthアカウント情報
- **sessions**: セッション情報
- **verificationToken**: メール認証トークン

### 2. コンテンツ管理

- **posts**: 記事本体
  - `id`: UUID (Primary Key)
  - `title`: タイトル
  - `slug`: スラッグ (URL)
  - `content`: 本文 (Markdown または JSON)
  - `status`: ステータス (`draft`, `published`, `archived`)
  - `authorId`: 作成者ID (Foreign Key to users.id)
  - `publishedAt`: 公開日時
  - `createdAt`: 作成日時
  - `updatedAt`: 更新日時 (更新時に自動更新)

## Enums

- **post_status**: `draft`, `published`, `archived`
