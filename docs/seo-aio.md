# SEO & AIO (AI Optimization) 設計

QuillRail では、検索エンジン (SEO) および AI エージェント (AIO) の双方に最適化されたセマンティックな構造を採用しています。

## 基本方針

1.  **セマンティックな HTML 構造**:
    - 適切なランドマーク要素 (`main`, `nav`, `section`, `header`, `footer`) の使用。
    - コンテンツの階層構造を意識した見出し (`h1`-`h6`) の利用。
2.  **メタデータの充実**:
    - Next.js Metadata API を活用した動的なメタタグ生成。
    - OpenGraph (OGP), Twitter カードのサポート。
3.  **構造化データ (JSON-LD)**:
    - `Organization`, `WebSite`, `Article` などのスキーマを提供。
4.  **AI 最適化 (AIO)**:
    - LLM がサイトの内容を即座に理解できるよう、専用のメタタグ (`ai-optimized`, `llm-summary`) を提供。
    - クローラー向けのクリーンなマークアップ。

## 実装詳細

### 共通メタデータ (`apps/web/src/app/layout.tsx`)
`siteConfig` を通じて、一貫したメタデータを提供しています。

### 構造化データ (`apps/web/src/components/json-ld.tsx`)
`JsonLd` コンポーネントにより、Google や AI エージェントが組織情報やサイト構造を把握できるようにしています。

### 自動生成リソース
- `robots.txt`: クローラーへの指示。
- `sitemap.xml`: Next.js の `sitemap.ts` により自動生成。

## AIO 特有の施策
- **LLM Summary**: メタデータにページの要約を含めることで、AI がコンテキストを迅速に把握できるようにしています。
- **ARIA Landmark**: 支援技術だけでなく、AI がページの主要部分を特定するのにも役立ちます。
