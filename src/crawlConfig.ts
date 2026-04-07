/**
 * デモ用設定（books.toscrape.com）
 *
 * 実際の利用では createScraper / buildSelectorExtractor を直接使ってください。
 */
import type { SelectorConfig } from "./types/config.js";

export interface DemoScraperConfig {
  source: string;
  startUrl: string;
  engine: "cheerio" | "playwright";
  playwright?: {
    listWaitSelector: string;
    detailWaitSelector: string;
  };
  selectors: SelectorConfig;
}

export const crawlConfig: DemoScraperConfig = {
  source: "books-toscrape",
  startUrl: "https://books.toscrape.com/",
  engine: "cheerio",
  playwright: {
    listWaitSelector: "article.product_pod",
    detailWaitSelector: "table.table-striped",
  },
  selectors: {
    list: {
      item: "article.product_pod",
      link: "h3 a",
      useLinkTitleAttr: true,
      nextPage: "ul.pager li.next a",
      fields: {
        price: { selector: "p.price_color" },
      },
    },
    detail: {
      fields: {
        description: { selector: "#product_description + p" },
      },
      table: "table.table-striped",
    },
  },
};
