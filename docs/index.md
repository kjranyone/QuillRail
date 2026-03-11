# QuillRail ドキュメント

QuillRail は、WordPressの代替を目指すモダンなブログエディタおよび配信プラットフォームです。

## 目次

- [アーキテクチャ概説 (Architecture)](architecture.md)
  - [Next.js 単体で成立するか？](architecture.md#30-nextjs-単体で成立するか)
- [データモデル設計 (Data Model)](data-model.md)
- [API 設計 (API Design)](api-design.md)
- [認証 (Authentication)](authentication.md)
- [プラグインシステム (Plugin System)](plugin-system.md)
- [SEO & AI 最適化 (SEO & AIO)](seo-aio.md)
- [デプロイと認証情報の管理 (Deployment)](deployment.md)
- [セキュリティ (Security)](security.md)

## プロジェクトの目的

- **開発者体験 (DX) の最大化**: TypeScriptによる型安全な開発環境。
- **パフォーマンス**: Cloudflare Pages/Workers によるエッジ実行。
- **拡張性**: WordPress のようなアクション/フィルターベースのプラグインシステム。
