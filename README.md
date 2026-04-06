# scraper-template

Crawlee + Prisma + SQLite で「一覧 → 詳細」をクロールする最小構成です。

## 呼び出し関係（ざっくり）

```
cli.ts
  → runCrawl.ts（crawlConfig を読み、Cheerio か Playwright で起動）
    → crawl/extractFromConfig.ts（セレクタ → extractList / extractDetail）
    → handlers/cheerioHandlers.ts | playwrightHandlers.ts（LIST / DETAIL ルーティング）
    → crawl/runListPage.ts | runDetailPage.ts（キュー・DB 保存の共通処理）
    → repositories/crawl.repository.ts（一覧行・詳細の Prisma 保存）
```

**いじる場所は基本 `src/crawlConfig.ts` だけ**（`source` / `startUrl` / `engine` / `selectors` / `playwright` の待機セレクタ）。

セレクタで表せないサイトでは `crawl/extractFromConfig.ts` を拡張するか、`buildExtractList` を自前で差し替える必要があります（現状は「一覧カード + リンク + 価格」「詳細は説明 + テーブル行」前提）。

## 型定義

`src/types/` に集約（`extract.ts`・`config.ts`・`handlers.ts`、`index.ts` で再エクスポート）。パッケージ利用時は `import type { ... } from "scraper-template"` で参照。

## 設定ファイル

`src/crawlConfig.ts` の `crawlConfig` を編集:

| 項目 | 意味 |
|------|------|
| `source` | DB のジョブ識別子 |
| `startUrl` | 一覧の開始 URL |
| `maxListPages` | 一覧の最大ページ数。**省略**すると「`selectors.list.nextPage` で取れる次ページリンクがある限り」最後まで（最終ページまで取得がデフォルト） |
| `engine` | `"cheerio"`（HTTP のみ）または `"playwright"` |
| `playwright` | `engine` が playwright のとき必須（一覧・詳細で DOM が揃うまで待つセレクタ） |
| `selectors.list` | 一覧の1件・リンク・価格・次ページ |
| `selectors.detail` | 詳細の説明文・テーブル |

## 一覧のページ送り（次はどう辿る？）

**HTML の「次へ」リンクの URL です。** `extractList` が `selectors.list.nextPage`（例: `ul.pager li.next a`）の **`href`（相対パス可）** を読み、現在の一覧 URL を基準に `new URL(href, listPageUrl)` で絶対 URL にして、次の LIST リクエストとしてキューに入れます。ページ番号をコードで増やすのではなく、**サイトが次ページに貼っているリンクに従う**動きです。最後のページでは通常「次」が無いので `href` が取れず、そこで一覧は終了します。

## 実行

```bash
pnpm db:generate && pnpm db:push
pnpm crawl
# 上書き例
pnpm crawl --max-pages 3 --engine playwright
pnpm crawl --start-url "https://books.toscrape.com/catalogue/page-1.html"
```

Playwright 利用時は初回 `pnpm exec playwright install`。

## DB

`ListItem` / `DetailContent` の可変部分は `payload`（JSON）。スキーマは `prisma/schema.prisma`。
