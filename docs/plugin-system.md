# プラグインシステム (Plugin System)

QuillRail は、WordPress のような **Action (アクション)** と **Filter (フィルター)** ベースのプラグインシステムを備えています。

## コア概念

## プラグインの構成要素

### 1. Plugin インターフェース

プラグインは以下の構造を持つオブジェクトとして実装されます。

- `name`: プラグインの一意識別名。
- `setup`: 初期化メソッド。Hono インスタンスを受け取り、カスタムルートの登録やミドルウェアの適用、フックの登録を行います。

### 2. Action (アクション)

特定のイベント（例: 記事作成後）に副作用（例: 通知送信、外部API連携）を挿入します。戻り値は期待されません。

- `hooks.addAction(hookName, callback, priority)`
- `hooks.doAction(hookName, ...args)`

### 3. Filter (フィルター)

データ（例: 記事本文、APIレスポンス）を加工・変換します。必ず加工後のデータを返却する必要があります。

- `hooks.addFilter(hookName, callback, priority)`
- `hooks.applyFilters(hookName, value, ...args)`

## 主要なフック

### 記事関連 (Posts)

- `posts:list`: 記事一覧取得時のフィルター。
- `post:get`: 個別記事取得時のフィルター。
- `post:before_create`: 記事保存前のデータ加工用フィルター。
- `post:after_create`: 記事保存後のアクション。
- `post:before_update`: 記事更新前のデータ加工用フィルター。
- `post:after_update`: 記事更新後のアクション。
- `post:before_delete`: 記事削除前のアクション。
- `post:after_delete`: 記事削除後のアクション。

### レイアウト・テーマ関連 (Layout/Theme)

- `layout:metadata`: Next.js のメタデータ (`Metadata` オブジェクト) を加工するフィルター。WordPress の `wp_head` に相当。
- `layout:body_class`: `<body>` タグのクラス名を加工するフィルター。WordPress の `body_class` に相当。
- `layout:footer`: フッター部分で実行されるアクション。WordPress の `wp_footer` に相当。

## フック一覧

### フィルター (Filters)

- `posts:list`: 記事一覧 (`Post[]`) を加工します。
- `post:get`: 個別記事 (`Post`) を加工します。
- `post:before_create`: 作成前の記事データ (`InsertPost`) を加工します。
- `post:before_update`: 更新前の記事データ (`UpdatePost`) を加工します。

### アクション (Actions)

- `post:after_create`: 記事作成後に実行されます。作成された記事データが渡されます。
- `post:after_update`: 記事更新後に実行されます。更新された記事データが渡されます。
- `post:before_delete`: 記事削除前に実行されます。削除対象の ID が渡されます。
- `post:after_delete`: 記事削除後に実行されます。削除された記事データが渡されます。

## プラグインの実装例

プラグインは `Plugin` インターフェースを満たすオブジェクトとして実装します。

```typescript
export const myPlugin: Plugin = {
  name: "my-plugin",
  setup: ({ app }) => {
    // フィルターの追加
    hooks.addFilter("post:before_create", (post) => {
      post.title = `[Modified] ${post.title}`;
      return post;
    });

    // カスタムルートの追加
    app.get("/my-custom-endpoint", (c) => c.text("Hello!"));
  },
};
```

## プラグインの有効化

`apps/web/src/server/index.ts` の `registerPlugins` 関数でプラグインを登録します。

## 実装済みプラグイン一覧

### wordpress-import-plugin

WordPress (WXR) XMLファイルから記事とメディアを一括インポートするプラグイン。

**エンドポイント:**

- `POST /api/import/wordpress` - 記事とメディアをインポート
- `POST /api/import/wordpress/media` - メディアのみインポート

**パラメータ:**
| パラメータ | 型 | 必須 | 説明 |
|-----------|-----|------|------|
| `file` | File | ✅ | WXR XMLファイル |
| `authorId` | string | ✅ | インポート先の著者ID |
| `importMedia` | string | ❌ | `"true"` でメディアもインポート |

**機能:**

- 投稿とページのインポート
- メディア（画像）のR2へのダウンロード・保存
- 投稿内の画像URLをR2のURLに自動置換
- ステータス変換

**使用例:**

```typescript
const formData = new FormData();
formData.append("file", wxrFile);
formData.append("authorId", "user-123");
formData.append("importMedia", "true");

const res = await fetch("/api/import/wordpress", {
  method: "POST",
  body: formData,
});

const result = await res.json();
// { message: "Imported 10 posts and 5 media files",
//   postCount: 10, mediaCount: 5, media: [...] }
```

### slug-generator-plugin

記事タイトルからURLスラグを自動生成するプラグイン。

### theme-customizer-plugin

テーマ設定（色、フォント、レイアウト）をカスタマイズするプラグイン。
