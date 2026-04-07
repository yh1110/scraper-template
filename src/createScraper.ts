import {
  CheerioCrawler,
  createCheerioRouter,
  createPlaywrightRouter,
  PlaywrightCrawler,
} from "crawlee";
import {
  attachCheerioDetailHandler,
  attachCheerioListHandler,
} from "./handlers/cheerioHandlers.js";
import {
  attachPlaywrightDetailHandler,
  attachPlaywrightListHandler,
} from "./handlers/playwrightHandlers.js";
import type { ScraperConfig } from "./types/config.js";

/**
 * 一覧→詳細クロールを実行するスクレイパーを作成する。
 *
 * @example
 * ```ts
 * const scraper = createScraper({
 *   source: 'my-site',
 *   startUrl: 'https://example.com/list',
 *   engine: 'cheerio',
 *   extractList: ($, listPageUrl) => ({ items: [...], nextPageUrl: null }),
 *   extractDetail: ($, detailUrl) => ({ title: '...' }),
 *   onListItem: async (item) => { await db.insert(item); },
 *   onDetailItem: async (detail) => { await db.insert(detail); },
 * });
 * await scraper.run();
 * ```
 */
export function createScraper(config: ScraperConfig) {
  const logPrefix = `[${config.source}]`;

  return {
    async run(): Promise<void> {
      const commonListDeps = {
        maxListPages: config.maxListPages,
        source: config.source,
        extractList: config.extractList,
        onListItem: config.onListItem,
        onDetailItem: config.onDetailItem,
        logPrefix,
      };

      const startRequest = [{ url: config.startUrl, label: "LIST", userData: { page: 1 } }];

      if (config.engine === "cheerio") {
        const router = createCheerioRouter();

        attachCheerioListHandler(router, commonListDeps);

        if (config.onDetailItem) {
          attachCheerioDetailHandler(router, {
            extractDetail: config.extractDetail,
            onDetailItem: config.onDetailItem,
            logPrefix,
          });
        }

        const crawler = new CheerioCrawler({
          requestHandler: router,
          maxConcurrency: config.crawlerOptions?.maxConcurrency ?? 3,
          requestHandlerTimeoutSecs: config.crawlerOptions?.requestHandlerTimeoutSecs ?? 60,
        });

        await crawler.run(startRequest);
        return;
      }

      // playwright
      const nav = config.playwright;
      if (!nav?.listWaitSelector || !nav?.detailWaitSelector) {
        throw new Error(
          "engine が playwright のときは playwright.listWaitSelector と playwright.detailWaitSelector が必要です",
        );
      }

      const router = createPlaywrightRouter();

      attachPlaywrightListHandler(router, {
        ...commonListDeps,
        navigation: nav,
      });

      if (config.onDetailItem) {
        attachPlaywrightDetailHandler(router, {
          extractDetail: config.extractDetail,
          onDetailItem: config.onDetailItem,
          logPrefix,
          navigation: nav,
        });
      }

      const crawler = new PlaywrightCrawler({
        requestHandler: router,
        maxConcurrency: config.crawlerOptions?.maxConcurrency ?? 2,
        requestHandlerTimeoutSecs: config.crawlerOptions?.requestHandlerTimeoutSecs ?? 120,
        headless: true,
      });

      await crawler.run(startRequest);
    },
  };
}
