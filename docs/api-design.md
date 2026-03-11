# API 設計 (API Design)

QuillRail の API は Hono フレームワークを使用して実装されており、Cloudflare Pages/Workers 上で動作します。

## ベースURL

`/api`

## エンドポイント

### 1. 記事関連 (Posts)

- `GET /posts`: 記事一覧を取得します。
  - フィルター (`posts:list`) が適用されます。
- `GET /posts/:id`: ID 指定で個別記事を取得します。
  - フィルター (`post:get`) が適用されます。
- `POST /posts`: 新しい記事を作成します。
  - 認証が必要です。
  - フィルター (`post:before_create`) とアクション (`post:after_create`) が適用されます。
  - スラッグが未指定の場合、タイトルから自動生成されます。
- `PUT /posts/:id`: 既存の記事を更新します。
  - 認証が必要です。
  - フィルター (`post:before_update`) とアクション (`post:after_update`) が適用されます。
- `DELETE /posts/:id`: 記事を削除します。
  - 認証が必要です。
  - アクション (`post:before_delete`, `post:after_delete`) が適用されます。

### 2. インポート関連 (Import)

- `POST /import/wordpress`: WordPress の WXR ファイルをインポートします。
  - **認証**: admin ロール必須
  - **Content-Type**: `multipart/form-data`
  - **パラメータ**:
    | フィールド | 型 | 必須 | 説明 |
    |-----------|-----|------|------|
    | `file` | File | ✅ | WXR XMLファイル |
    | `authorId` | string | ✅ | インポート先の著者ID |
    | `importMedia` | string | ❌ | `"true"` でメディアもR2に保存 |
  - **機能**: 投稿・ページのインポート、メディアのR2保存、URL自動置換
  - **レスポンス**:
    ```json
    {
      "message": "Imported 10 posts and 5 media files",
      "postCount": 10,
      "mediaCount": 5,
      "media": [{ "originalUrl": "...", "newUrl": "..." }]
    }
    ```

- `POST /import/wordpress/media`: メディアのみインポートします。
  - **認証**: admin ロール必須
  - **Content-Type**: `multipart/form-data`
  - **パラメータ**: `file` (WXR XMLファイル)
  - **機能**: 画像をR2にダウンロード・保存

### 3. メディア関連 (Media)

- `POST /upload`: 画像をR2にアップロードします。
  - **認証**: 必須
  - **Content-Type**: `multipart/form-data`
  - **パラメータ**: `file` (画像ファイル)
  - **対応形式**: JPEG, PNG, GIF, WebP
  - **レスポンス**:
    ```json
    { "url": "/api/file/uploads/...", "key": "uploads/..." }
    ```

- `GET /file/*`: R2からファイルを取得します。
  - **パス**: `/api/file/{key}`
  - **レスポンス**: ファイルのバイナリデータ（Content-Typeヘッダー付き）

### 4. ユーザー管理 (Users)

- `GET /users`: ユーザー一覧を取得します。
  - **認証**: admin ロール必須
- `PUT /users/:id/role`: ユーザーのロールを変更します。
  - **認証**: admin ロール必須
  - **ボディ**: `{ "role": "admin" | "editor" | "viewer" }`
- `DELETE /users/:id`: ユーザーを削除します。
  - **認証**: admin ロール必須

## 実装

Hono のインスタンスは `apps/web/src/server/index.ts` で定義され、Next.js の Route Handlers (`apps/web/src/app/api/[[...route]]/route.ts`) から呼び出されます。

```typescript
// apps/web/src/app/api/[[...route]]/route.ts
import { handle } from "hono/vercel";
import app from "@/server";

export const runtime = "edge";

export const GET = handle(app);
export const POST = handle(app);
// ...
```
