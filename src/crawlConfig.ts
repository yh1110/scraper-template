/**
 * クロール対象サイトの設定（ここだけ編集すればよい想定）
 *
 * 処理の流れ:
 * 1. cli.ts / runCrawl.ts がこの設定を読む
 * 2. extractFromConfig がセレクタから extractList / extractDetail を生成
 * 3. handlers → crawl/runListPage | runDetailPage → repositories
 */

import type { CrawlConfig } from "./types/config.js";

/** 既定（books.toscrape.com 相当のセレクタ）。別サイトなら差し替え */
export const crawlConfig: CrawlConfig = {
  source: "books-toscrape",
  startUrl: "https://books.toscrape.com/",
  engine: "cheerio",
  playwright: {
    listWaitSelector: "article.product_pod",
    detailWaitSelector: "table.table.table-striped",
  },
  selectors: {
    list: {
      item: "article.product_pod",
      link: "h3 a",
      useLinkTitleAttr: true,
      price: "p.price_color",
      nextPage: "ul.pager li.next a",
    },
    detail: {
      descriptionAnchor: "#product_description",
      productTable: "table.table.table-striped",
    },
  },
};
