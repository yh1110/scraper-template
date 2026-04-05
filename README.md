# scraper-template

**Crawlee + Prisma + SQLite** による「一覧 → 詳細」パターンのスクレイピングテンプレートです。  
GitHub の **Use this template** ボタンから新プロジェクトを作成し、セレクタと URL を差し替えるだけで本番サイトに適用できます。

## アーキテクチャ

```
LIST ページ ──┬── ListItem を upsert（Prisma / SQLite）
              ├── 各詳細 URL を DETAIL としてキューに追加
              └── 次ページがあれば LIST を継続（ページネーション）

DETAIL ページ ──── DetailContent を upsert（ListItem と 1:1）
```

### クローラーの選択

| テンプレート | ファイル | 用途 |
|---|---|---|
| **CheerioCrawler** | `cheerio-template.ts` | 静的 HTML のみで十分なサイト（高速・軽量） |
| **PlaywrightCrawler** | `playwright-template.ts` | JS レンダリングが必要なサイト（SPA、遅延読込など） |

両テンプレートはキュー設計・DB 操作が共通で、HTML 取得部分だけ異なります。

## ファイル構成

```
src/
├── cheerio-template.ts     # CheerioCrawler テンプレート本体
├── playwright-template.ts  # PlaywrightCrawler テンプレート本体
├── types.ts                # ListDetailTemplateOptions 等の型定義
├── constants.ts            # デモ用定数（DEMO_BOOKS_BASE, DEMO_SOURCE_ID）
├── demo-books-extract.ts   # デモ用の抽出関数（extractDemoList / extractDemoDetail）
├── demo-cheerio.ts         # デモ実行エントリ（Cheerio 版）
├── demo-playwright.ts      # デモ実行エントリ（Playwright 版）
├── prisma.ts               # PrismaClient シングルトン
├── env.ts                  # DATABASE_URL のデフォルト設定
└── index.ts                # 公開 API の re-export
prisma/
└── schema.prisma           # DB スキーマ（ListItem / DetailContent）
```

## DB スキーマ

`prisma/schema.prisma` に定義された 2 テーブル構成:

| モデル | 役割 | 主なカラム |
|---|---|---|
| **ListItem** | 一覧ページの 1 行 | `source`, `itemKey`, `listPageUrl`, `pageIndex`, `payload`(JSON) |
| **DetailContent** | 詳細ページの取得結果 | `listItemId`(1:1), `detailUrl`, `payload`(JSON) |

サイト固有のフィールドは `payload`（JSON）に格納し、スキーマ変更なしで複数サイトに対応します。

## セットアップ

```bash
# 依存パッケージのインストール
pnpm install

# Prisma Client の生成
pnpm db:generate

# DB のマイグレーション（SQLite ファイルを自動作成）
pnpm db:push

# Playwright を使う場合はブラウザのインストールも必要
pnpm exec playwright install
```

## デモの実行

デモは [books.toscrape.com](https://books.toscrape.com) から最大 2 ページ分の書籍一覧を取得し、各書籍の詳細ページも巡回して `data/template.db` に保存します。

```bash
# Cheerio 版（軽量・高速）
pnpm demo:cheerio

# Playwright 版（ブラウザ描画あり）
pnpm demo:playwright
```

## 本番サイトへの適用手順

### 1. 抽出関数を作成する

`demo-books-extract.ts` を参考に、対象サイト用の抽出関数を作成します。

```typescript
// my-site-extract.ts
export function extractMyList($: CheerioAPI, listPageUrl: string) {
  const items = [];
  $(".job-card").each((_, el) => {
    const card = $(el);
    items.push({
      itemKey: card.attr("data-id"),
      title: card.find(".title").text().trim(),
      detailAbsUrl: new URL(card.find("a").attr("href"), listPageUrl).href,
      salary: card.find(".salary").text().trim(),
    });
  });
  const nextRelativeHref = $("a.next-page").attr("href") ?? null;
  return { items, nextRelativeHref };
}
```

### 2. テンプレートの import 先を変更

`cheerio-template.ts` または `playwright-template.ts` をコピーし、import する抽出関数とベース URL を差し替えます。

### 3. オプションの調整

```typescript
await runCheerioListDetailTemplate({
  maxListPages: 10,       // ページネーションの上限
  source: "my-site-v1",  // DB 上のソース識別子
});
```

## npm scripts

| コマンド | 説明 |
|---|---|
| `pnpm db:generate` | Prisma Client を生成 |
| `pnpm db:push` | スキーマを SQLite に反映 |
| `pnpm demo:cheerio` | Cheerio デモを実行 |
| `pnpm demo:playwright` | Playwright デモを実行 |
