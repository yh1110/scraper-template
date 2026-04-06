import { prisma } from "@lib/prisma";
import {
  CheerioCrawler,
  createCheerioRouter,
  createPlaywrightRouter,
  PlaywrightCrawler,
} from "crawlee";
import {
  buildExtractDetail,
  buildExtractList,
} from "./crawl/extractFromConfig.js";
import { crawlConfig as defaultCrawlConfig } from "./crawlConfig.js";
import {
  attachCheerioDetailHandler,
  attachCheerioListHandler,
} from "./handlers/cheerioHandlers.js";
import {
  attachPlaywrightDetailHandler,
  attachPlaywrightListHandler,
} from "./handlers/playwrightHandlers.js";
import type { CrawlConfig } from "./types/config.js";

const logPrefix = "[crawl]";

function mergeConfig(
  base: CrawlConfig,
  overrides?: Partial<CrawlConfig>,
): CrawlConfig {
  if (!overrides) return base;
  return {
    ...base,
    ...overrides,
    maxListPages:
      overrides.maxListPages !== undefined
        ? overrides.maxListPages
        : base.maxListPages,
    selectors: {
      list: { ...base.selectors.list, ...overrides.selectors?.list },
      detail: { ...base.selectors.detail, ...overrides.selectors?.detail },
    },
    playwright: overrides.playwright ?? base.playwright,
  };
}

/**
 * `crawlConfig.ts` の設定で一覧→詳細クロールを実行。
 * CLI やテストから `Partial<CrawlConfig>` で上書き可。
 */
export async function runCrawl(
  overrides?: Partial<CrawlConfig>,
): Promise<void> {
  const config = mergeConfig(defaultCrawlConfig, overrides);

  const extractList = buildExtractList(config.selectors.list);
  const extractDetail = buildExtractDetail(config.selectors.detail);

  const common = {
    maxListPages: config.maxListPages,
    source: config.source,
    startUrl: config.startUrl,
    extractList,
    extractDetail,
  };

  if (config.engine === "cheerio") {
    const router = createCheerioRouter();

    attachCheerioListHandler(router, {
      ...common,
      logPrefix,
    });

    attachCheerioDetailHandler(router, {
      extractDetail: common.extractDetail,
      logPrefix,
    });

    const crawler = new CheerioCrawler({
      requestHandler: router,
      maxConcurrency: 3,
      requestHandlerTimeoutSecs: 60,
    });

    try {
      await crawler.run([
        { url: config.startUrl, label: "LIST", userData: { page: 1 } },
      ]);
    } finally {
      await prisma.$disconnect();
    }
    return;
  }

  const nav = config.playwright;
  if (!nav?.listWaitSelector || !nav?.detailWaitSelector) {
    throw new Error(
      "engine が playwright のときは crawlConfig.playwright に listWaitSelector と detailWaitSelector が必要です",
    );
  }

  const router = createPlaywrightRouter();
  attachPlaywrightListHandler(router, {
    ...common,
    logPrefix,
    navigation: nav,
  });
  attachPlaywrightDetailHandler(router, {
    extractDetail: common.extractDetail,
    logPrefix,
    navigation: nav,
  });

  const crawler = new PlaywrightCrawler({
    requestHandler: router,
    maxConcurrency: 2,
    requestHandlerTimeoutSecs: 120,
    headless: true,
  });

  try {
    await crawler.run([
      { url: config.startUrl, label: "LIST", userData: { page: 1 } },
    ]);
  } finally {
    await prisma.$disconnect();
  }
}
