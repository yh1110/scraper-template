# @yh1110/crawlee-recipes

Crawlee ベースの汎用スクレイパーライブラリ。  
一覧ページのページネーション追跡・詳細ページ取得といったクロールのユースケースを、シンプルなコールバック API で実装できます。

## インストール

```bash
pnpm add @yh1110/crawlee-recipes crawlee
# Playwright を使う場合
pnpm add playwright
pnpm exec playwright install
```

## 基本的な使い方

### パターン 1: extractList / extractDetail を自前で実装する

```typescript
import { createScraper } from '@yh1110/crawlee-recipes';

const scraper = createScraper({
  source: 'my-site',
  startUrl: 'https://example.com/list',
  engine: 'cheerio', // 'cheerio' | 'playwright'

  extractList: ($, listPageUrl) => {
    const items = [];
    $('article.card').each((_, el) => {
      const link = $(el).find('h2 a');
      items.push({
        itemKey: link.attr('href') ?? '',
        detailUrl: new URL(link.attr('href') ?? '', listPageUrl).href,
        payload: { title: link.text().trim() },
      });
    });
    return {
      items,
      nextPageUrl: $('a.next').attr('href') ?? null, // null で終了
    };
  },

  extractDetail: ($, detailUrl) => ({
    body: $('article.content').text().trim(),
    publishedAt: $('time').attr('datetime') ?? null,
  }),

  // 1件ずつ逐次呼び出される（メモリ安全）
  onListItem: async (item) => {
    await db.listItems.upsert(item);
  },
  onDetailItem: async (detail) => {
    await db.details.insert(detail);
  },
});

await scraper.run();
```

### パターン 2: CSS セレクタだけで済む場合は buildSelectorExtractor を使う

```typescript
import { createScraper, buildSelectorExtractor } from '@yh1110/crawlee-recipes';

const { extractList, extractDetail } = buildSelectorExtractor({
  list: {
    item: 'article.product_pod',
    link: 'h3 a',
    useLinkTitleAttr: true,
    nextPage: 'ul.pager li.next a',
    fields: {
      price: { selector: 'p.price_color' },
    },
  },
  detail: {
    fields: {
      description: { selector: '#product_description + p' },
    },
    table: 'table.table-striped', // テーブル行を { key: value } に自動変換
  },
});

const scraper = createScraper({
  source: 'books-toscrape',
  startUrl: 'https://books.toscrape.com/',
  engine: 'cheerio',
  extractList,
  extractDetail,
  onListItem: async (item) => { /* 保存処理 */ },
  onDetailItem: async (detail) => { /* 保存処理 */ },
});

await scraper.run();
```

## API

### `createScraper(config)`

| オプション | 型 | 必須 | 説明 |
|---|---|---|---|
| `source` | `string` | ✓ | クローラー識別子 |
| `startUrl` | `string` | ✓ | 一覧の開始 URL |
| `engine` | `'cheerio' \| 'playwright'` | ✓ | クロールエンジン |
| `extractList` | `ExtractListFn` | ✓ | 一覧ページの抽出ロジック |
| `extractDetail` | `ExtractDetailFn` | ✓ | 詳細ページの抽出ロジック |
| `onListItem` | `OnListItemFn` | ✓ | 一覧アイテム取得時のコールバック |
| `onDetailItem` | `OnDetailItemFn` | | 詳細取得時のコールバック（省略時は詳細クロールなし） |
| `maxListPages` | `number` | | 一覧の最大ページ数（省略時は最終ページまで） |
| `playwright` | `object` | | engine が playwright のとき必須 |
| `crawlerOptions` | `object` | | Crawlee の crawler オプション上書き |

### `buildSelectorExtractor(config)`

CSS セレクタから `extractList` / `extractDetail` を生成するユーティリティ。

### コールバックに渡るデータ

**`onListItem(item)`**
```typescript
{
  source: string;
  itemKey: string;
  listPageUrl: string;
  pageIndex: number;
  detailUrl: string;
  payload: JsonObject; // extractList で返した payload
}
```

**`onDetailItem(detail)`**
```typescript
{
  listItemKey: string; // 対応する一覧アイテムの itemKey
  detailUrl: string;
  payload: JsonObject; // extractDetail で返した内容
}
```

## メモリ管理

- `onListItem` は 1 件ずつ逐次呼び出されます（全件バッファしません）
- 詳細リクエストのキューは Crawlee の `RequestQueue`（ディスクバック）に委譲するためメモリを圧迫しません
- バルク INSERT したい場合は利用者側でバッファしてください

```typescript
const buffer = [];
onListItem: async (item) => {
  buffer.push(item);
  if (buffer.length >= 50) await db.batchInsert(buffer.splice(0));
},
```

## ライセンス

MIT
