# テーマカスタマイザー設計 (Theme Customizer)

WordPress のテーマカスタマイザー（外観 > カスタマイズ）に相当する WYSIWYG テーマ編集機能の設計ドキュメント。

## 1. 概要

管理画面からサイトの外観（カラー、フォント、レイアウト）をリアルタイムプレビュー付きで編集できる機能。
WordPress の「Customizer」と同様に、左パネルで設定を変更しながら右パネルでサイトのプレビューを即時確認できる。

### 1.1 ゴール

- **WYSIWYG**: 設定変更が即座にプレビューに反映される。
- **永続化**: テーマ設定を DB に保存し、公開サイトに反映する。
- **拡張性**: プラグインフック経由でテーマセクションを追加可能にする。
- **導線の明確化**: 管理画面サイドバーから 1 クリックでアクセスできる。

## 2. ユーザーフロー（導線）

```
管理画面サイドバー
├── 📝 記事管理
├── 🎨 テーマ編集        ← 新規追加
├── 👤 Author設定
├── 📥 WordPressインポート
└── ⚙️ サイト設定
```

1. 管理者がサイドバーの「🎨 テーマ編集」をクリック。
2. テーマカスタマイザーページが開く（`/admin/theme`）。
3. 左パネル: カラー・タイポグラフィ・レイアウト等のセクションを切り替えて編集。
4. 右パネル: iframe 内で公開サイトのプレビューがリアルタイム更新。
5. 「公開する」ボタンで設定を DB に保存し、公開サイトに即反映。

## 3. データモデル

### 3.1 theme_settings テーブル

テーマ設定を key-value ペアで保存する。WordPress の `wp_options` テーブルに相当。

```sql
CREATE TABLE theme_settings (
  id       TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  key      TEXT NOT NULL UNIQUE,
  value    TEXT NOT NULL,       -- JSON string
  updated_at INTEGER NOT NULL
);
```

### 3.2 Drizzle スキーマ

```typescript
export const themeSettings = sqliteTable('theme_settings', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  key: text('key').notNull().unique(),
  value: text('value').notNull(),    // JSON string
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .$defaultFn(() => new Date()).notNull(),
})
```

### 3.3 設定キーの定義

| キー | 値の型 | デフォルト | 説明 |
|:---|:---|:---|:---|
| `colors` | `ThemeColors` | `{ primary: '#18181b', background: '#ffffff', foreground: '#171717', accent: '#3b82f6', muted: '#f4f4f5' }` | サイトカラー |
| `typography` | `ThemeTypography` | `{ fontFamily: 'Geist, sans-serif', fontSize: '16px', headingFontFamily: 'Geist, sans-serif', lineHeight: '1.75' }` | フォント設定 |
| `layout` | `ThemeLayout` | `{ maxWidth: '768px', headerStyle: 'simple', footerStyle: 'minimal' }` | レイアウト設定 |

## 4. API 設計 (Hono)

### 4.1 テーマ設定取得

```
GET /api/theme/settings
```

- **認証**: 不要（公開サイトのCSS生成にも使用）
- **レスポンス**: `{ colors: {...}, typography: {...}, layout: {...} }`

### 4.2 テーマ設定更新

```
PUT /api/theme/settings
```

- **認証**: 必要（admin ロール）
- **リクエストボディ**: `{ colors?: {...}, typography?: {...}, layout?: {...} }`
- **レスポンス**: 更新後の設定オブジェクト

## 5. アーキテクチャ層

### 5.1 ドメイン層

```
src/domain/models/theme-settings.ts     -- ThemeSettings 型定義
src/domain/repositories/theme-settings-repository.ts -- リポジトリインターフェース
```

### 5.2 インフラ層

```
src/infrastructure/repositories/drizzle-theme-settings-repository.ts -- Drizzle 実装
```

### 5.3 ユースケース層

```
src/usecases/theme/theme-usecases.ts -- getThemeSettings, updateThemeSettings
```

### 5.4 API 層

```
src/server/index.ts -- Hono ルートに theme エンドポイント追加
```

### 5.5 UI 層

```
src/app/admin/theme/page.tsx          -- テーマカスタマイザーページ
src/components/theme-customizer.tsx    -- カスタマイザー本体（左パネル+プレビュー）
src/components/theme-preview.tsx       -- iframe プレビューコンポーネント
```

## 6. UI 設計

### 6.1 レイアウト構成

```
┌─────────────────────────────────────────────────────────┐
│ ← 管理画面に戻る                    [公開する] [リセット] │
├──────────────────┬──────────────────────────────────────┤
│  設定パネル (左)   │        プレビュー (右)                │
│                  │                                      │
│  ▼ カラー         │   ┌──────────────────────────────┐  │
│    メインカラー    │   │                              │  │
│    背景色         │   │    サイトプレビュー             │  │
│    テキスト色      │   │    (iframe)                   │  │
│    アクセント色    │   │                              │  │
│                  │   │                              │  │
│  ▼ タイポグラフィ  │   │                              │  │
│    フォント       │   │                              │  │
│    サイズ         │   │                              │  │
│    行間          │   │                              │  │
│                  │   └──────────────────────────────┘  │
│  ▼ レイアウト     │                                      │
│    最大幅        │                                      │
│    ヘッダー      │                                      │
│    フッター      │                                      │
└──────────────────┴──────────────────────────────────────┘
```

### 6.2 リアルタイムプレビュー

- iframe 内にプレビュー専用エンドポイント (`/admin/theme/preview`) を表示。
- 設定変更時に `postMessage` で CSS 変数をリアルタイム注入。
- 保存前でも視覚的にフィードバックを提供（WYSIWYG）。

### 6.3 プレビューページ

`/admin/theme/preview` はブログのフロントページを模したプレビューレイアウトを表示する。
テーマ設定の CSS 変数を `<style>` タグで注入し、`window.addEventListener('message', ...)` で
リアルタイム更新を受け取る。

## 7. プラグイン連携

既存の HookSystem を活用して、テーマカスタマイザーを拡張可能にする。

```typescript
// テーマ設定の保存前フック
hooks.addFilter('theme:before_save', (settings) => {
  // カスタムバリデーション等
  return settings;
});

// CSS 変数生成フック
hooks.addFilter('theme:css_variables', (cssVars, settings) => {
  // プラグインが独自の CSS 変数を追加
  return cssVars;
});
```

## 8. CSS 変数の適用フロー

1. テーマ設定が DB から読み込まれる。
2. `layout.tsx` の `<head>` に `<style>` タグとして CSS 変数を注入。
3. 各コンポーネントは CSS 変数を参照してスタイルを適用。
4. テーマカスタマイザーでは `postMessage` 経由で iframe 内の CSS 変数を即時更新。

```
DB (theme_settings)
    ↓ API
layout.tsx → <style>:root { --theme-primary: #18181b; ... }</style>
    ↓
Components → color: var(--theme-primary)
```

## 9. 実装順序

1. データモデル: `theme_settings` テーブル + Drizzle スキーマ
2. ドメイン層: ThemeSettings 型 + リポジトリインターフェース
3. インフラ層: Drizzle リポジトリ実装
4. ユースケース層: get/update テーマ設定
5. API: Hono ルート追加
6. プレビューページ: `/admin/theme/preview`
7. カスタマイザー UI: 設定パネル + iframe プレビュー
8. 導線: サイドバーにナビゲーション追加
9. 公開サイトへの CSS 変数注入
