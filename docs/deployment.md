# デプロイと認証情報の管理

QuillRail は Cloudflare Pages にデプロイされます。デプロイ時の認証情報およびアプリケーションの環境変数の管理方法は以下の通りです。

## 1. Cloudflare への認証 (デプロイ実行用)

デプロイを実行するためには、Cloudflare の権限（API トークン）が必要です。

### ローカル環境からのデプロイ

`scripts/deploy.sh` を使用してローカルからデプロイする場合、以下のいずれかの方法で認証します。

1. **環境変数による認証**:
   - `CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID` を環境変数に設定します。
   - プロジェクトルートの `.env` ファイルにこれらを記述しておくと、スクリプト実行時に自動的に読み込まれます。
2. **OAuth 認証 (推奨)**:
   - 環境変数が設定されていない場合、スクリプトは自動的に `wrangler login` を試行します。ブラウザが開き、Cloudflare アカウントでログインすることで認証が完了します。

### CI/CD (GitHub Actions)

GitHub にプッシュすると、自動的に Cloudflare Pages へデプロイされます。
この際の認証には、GitHub リポジトリの **Settings > Secrets and variables > Actions** に以下のシークレットを登録しておく必要があります。

- `CLOUDFLARE_API_TOKEN`: Cloudflare の API トークン（「Cloudflare Pages の編集」権限が必要）
- `CLOUDFLARE_ACCOUNT_ID`: Cloudflare のアカウント ID

## 2. アプリケーションのリソース (D1 データベースなど)

データベースや R2 バケットなどのリソースは Cloudflare の管理画面または `wrangler` コマンドで作成します。

### D1 データベースの作成

```bash
pnpm wrangler d1 create quillrail-db
```

作成後、`wrangler.toml` の `database_id` を取得した ID に更新します。

### R2 バケットの作成

メディアファイル（画像など）の保存用に R2 バケットを作成します。

```bash
pnpm wrangler r2 bucket create quillrail-media
```

作成後、`wrangler.toml` に R2 バインディングを追加します：

```toml
[[r2_buckets]]
binding = "R2"
bucket_name = "quillrail-media"
```

#### R2 パブリックアクセスの設定（オプション）

R2 バケットを公開する場合：

1. Cloudflare Dashboard で R2 バケットを選択
2. Settings > Public access > Custom Domains からドメインを追加
3. 環境変数 `R2_PUBLIC_URL` に公開URLを設定

```bash
pnpm wrangler pages secret set R2_PUBLIC_URL
# 入力: https://cdn.example.com
```

### データベースのデプロイ (マイグレーションの適用)

```bash
pnpm wrangler d1 migrations apply DB --remote
```

### アプリケーションの環境変数 (秘密情報)

`AUTH_SECRET` などの秘密情報は以下のコマンドで設定します。

```bash
pnpm wrangler pages secret set AUTH_SECRET
```

## デプロイ手順

### プロダクションデプロイ (main ブランチ)

```bash
pnpm deploy
```

### プレビューデプロイ

```bash
pnpm deploy:preview
```
