# フロントエンド UI/UX フロー (Frontend Flow)

QuillRail のフロントエンドにおける、主要なユーザー体験（UX）と画面遷移のフローを定義します。

## 1. 全体フロー概略

QuillRail は大きく分けて、**「公開サイト（Public）」**、**「管理画面（Admin）」**、**「初期設定（Setup）」** の 3 つのフェーズで構成されます。

```mermaid
graph TD
    Start((開始)) --> CheckSetup{セットアップ済み?}
    CheckSetup -- No --> Setup[/setup]
    Setup --> SetupDone{完了}
    SetupDone --> Login[/login]
    
    CheckSetup -- Yes --> Login
    Login --> AdminDashboard[/admin/posts]
    
    subgraph 管理画面 (Admin)
        AdminDashboard --> CreatePost[/admin/posts/new]
        AdminDashboard --> EditPost[/admin/posts/:id/edit]
        AdminDashboard --> ThemeEditor[/admin/theme]
        AdminDashboard --> WPImport[/admin/import]
        AdminDashboard --> Settings[/admin/settings]
    end
    
    subgraph 公開サイト (Public)
        PublicHome[/] --> PostDetail[/:slug]
    end
    
    ThemeEditor -.-> |プレビュー| PublicHome
    CreatePost --> |公開| PublicHome
```

---

## 2. 詳細フロー解説

### 2.1 初期セットアップ (`/setup`)
ユーザーが最初に QuillRail を起動した際のフローです。
1.  **DB 未初期化検知**: `middleware` または `layout` が管理ユーザーの不在を検知。
2.  **セットアップ画面**: `/setup` へリダイレクト。
3.  **管理者登録**: ユーザー名、メールアドレス、パスワードを設定。
4.  **DB 書き込み**: Cloudflare D1 に管理者情報を保存。
5.  **完了**: 自動的にログイン画面へ。

### 2.2 認証フロー (`/login`)
NextAuth.js (Auth.js) を使用した認証フローです。
- **ログイン要求**: 保護されたルート (`/admin/*`) へのアクセス時に発動。
- **プロバイダー選択**: 現在は Credentials (Email/Password) が主流。GitHub ログインも対応予定。
- **セッション発行**: 成功後、管理画面のダッシュボードへ遷移。

### 2.3 記事作成・管理フロー (`/admin/posts`)
エディタを中心とした執筆フローです。
1.  **一覧画面 (`/admin/posts`)**: 作成済み記事のリスト表示、検索、削除。
2.  **新規作成 (`/admin/posts/new`)**: タイトル入力、スラグ自動生成、TipTap エディタでの執筆。
3.  **保存/公開**: 
    - 下書き保存: 公開サイトには表示されない。
    - 公開: `next/cache` をパージし、即座にサイトへ反映。

### 2.4 テーマカスタマイズフロー (`/admin/theme`)
リアルタイムプレビューを伴うデザイン編集フローです。
1.  **エディタ起動**: 左側に設定パネル（カラー、フォント等）、右側に iframe プレビュー。
2.  **リアルタイム編集**: 
    - パネルの値を変更 → `postMessage` で iframe 内の CSS 変数を更新。
    - 保存せずに見た目を確認可能 (WYSIWYG)。
3.  **公開**: 設定を JSON として DB に保存。サイト全体の `:root` スタイルが更新される。

---

## 3. コンポーネント構成 (Frontend Stack)

| 画面タイプ | 技術要素 | 役割 |
| :--- | :--- | :--- |
| **全画面共通** | Tailwind CSS v4 | スタイリングの基盤 |
| **エディタ** | TipTap / Lucide React | リッチテキスト編集とアイコン |
| **プレビュー** | iframe + postMessage | 隔離された環境でのデザイン反映 |
| **データ取得** | React Server Components | 高速な SSR と SEO 対応 |
| **状態管理** | React Hook Form + Zod | フォームバリデーションと入力管理 |

## 4. 今後の改善ポイント (UX Debt)

- [ ] **ドラッグ＆ドロップによる画像アップロード**: R2 連携の強化。
- [ ] **ダークモード同期**: システム設定との自動連携。
- [ ] **モバイルプレビュー**: カスタマイザー内でのデバイス切り替え。
- [ ] **一括操作**: 記事の複数選択による削除やカテゴリ変更。
