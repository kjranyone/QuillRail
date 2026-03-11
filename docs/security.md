# セキュリティ (Security)

2026-03-08 作成

QuillRailのセキュリティ対策の概要と改善計画について記載します。

## 現状の実装

### 認証 (Authentication)

- **実装済み**: Auth.js (NextAuth v5) + GitHub OAuth
- **ファイル**: `apps/web/src/auth.ts`
- **機能**:
  - OAuth認証フロー
  - セッション管理
  - 初回ログインユーザーの自動admin昇格

### 認可 (Authorization)

- **実装済み**: ロールベースアクセス制御 (RBAC)
- **ロール**: `admin`, `editor`, `viewer`
- **ファイル**: `apps/web/src/lib/auth-middleware.ts`
- **ミドルウェア**:
  - `authMiddleware`: 認証済みユーザーのみアクセス可能（書き込みはeditor以上）
  - `adminOnlyMiddleware`: adminロールのみアクセス可能

### 入力バリデーション

- **実装済み**: Zod によるバリデーション
- **ファイル**: APIエンドポイントごとに実装
- **例**:
  ```typescript
  zValidator(
    "json",
    z.object({
      title: z.string().min(1),
      content: z.string().min(1),
    }),
  );
  ```

## 改善が必要な項目

### 高優先度

#### 1. Rate Limiting（レート制限）

**現状**: 未実装

**目的**: API乱用防止、DoS攻撃対策

**推奨実装**:

```typescript
import { rateLimiter } from "hono-rate-limiter";

const limiter = rateLimiter({
  windowMs: 15 * 60 * 1000, // 15分
  max: 100, // 最大100リクエスト
});

app.use("/api/*", limiter);
```

**実装箇所**: `apps/web/src/server/index.ts`

#### 2. 入力サニタイゼーション (XSS対策)

**現状**: 未実装

**目的**: ユーザー入力のサニタイズ、XSS防止

**推奨実装**:

```typescript
import DOMPurify from "dompurify";

// 投稿保存前のサニタイズ
const sanitizedContent = DOMPurify.sanitize(post.content);
```

**実装箇所**:

- `apps/web/src/usecases/post/post-usecases.ts`
- `apps/web/src/components/editor.tsx`

#### 3. 監査ログ

**現状**: 未実装

**目的**: セキュリティイベントの追跡、不審なアクセスの検知

**推奨実装**:

```typescript
// 認証イベント
logger.info("User logged in", { userId, ip, userAgent });

// 認可チェック
logger.warn("Unauthorized access attempt", { userId, resource, ip });

// データ変更
logger.info("Post updated", { postId, userId, changes });
```

**実装箇所**:

- `apps/web/src/auth.ts`
- `apps/web/src/lib/auth-middleware.ts`
- `apps/web/src/server/index.ts`

### 中優先度

#### 4. CSRF対策

**現状**: NextAuthのデフォルトCSRF対策に依存

**推奨**: 追加のCSRFトークン検証の実装を検討

**実装箌所**: `apps/web/src/lib/csrf-middleware.ts` (新規作成)

#### 5. パスワードポリシー

**現状**: OAuthのみのため該当なし（メール/パスワード認証を追加する場合に対応必要）

## 実装ロードマップ

### Phase 1: 基本対策（1-2週間）

- [ ] Rate Limiting追加
- [ ] 入力サニタイゼーション追加
- [ ] 監査ログ追加

### Phase 2: 強化対策（2-4週間）

- [ ] CSRF対策の強化
- [ ] セキュリティヘッダーの確認（CSP, HSTS等）
- [ ] 定期的なセキュリティ監査プロセス確立

## 関連ファイル

- 認証: `apps/web/src/auth.ts`
- 認可: `apps/web/src/lib/auth-middleware.ts`
- API: `apps/web/src/server/index.ts`
- ユーザースキーマ: `apps/web/src/db/schema.ts`

## 召集

セキュリティは継続的なプロセスです。このドキュメントは定期的に更新し、新たな脅威や実装状況を反映させてください。
