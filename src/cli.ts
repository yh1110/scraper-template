#!/usr/bin/env node
/**
 * デモ CLI（books.toscrape.com をクロールしてコンソール出力）
 *
 * 使い方:
 *   pnpm crawl
 *   pnpm crawl --max-pages 3
 *   pnpm crawl --engine playwright
 */
import { Command } from "commander";
import { crawlConfig } from "./crawlConfig.js";
import { buildSelectorExtractor, createScraper } from "./index.js";

const program = new Command();

program
  .name("scraper-template")
  .description("一覧→詳細クローラ（設定は src/crawlConfig.ts）")
  .option("--max-pages <n>", "一覧の最大ページ数（省略時は最終ページまで）")
  .option("--start-url <url>", "開始 URL（省略時は crawlConfig.startUrl）")
  .option(
    "--engine <cheerio|playwright>",
    "cheerio または playwright（省略時は crawlConfig.engine）",
  );

program.parse(process.argv);

const opts = program.opts<{
  maxPages?: string;
  startUrl?: string;
  engine?: string;
}>();

const { extractList, extractDetail } = buildSelectorExtractor(crawlConfig.selectors);

const scraper = createScraper({
  source: crawlConfig.source,
  startUrl: opts.startUrl ?? crawlConfig.startUrl,
  engine:
    opts.engine === "cheerio" || opts.engine === "playwright" ? opts.engine : crawlConfig.engine,
  ...(opts.maxPages !== undefined ? { maxListPages: Number(opts.maxPages) } : {}),
  playwright: crawlConfig.playwright,
  extractList,
  extractDetail,
  onListItem: async (item) => {
    console.log("[LIST]", item.source, item.itemKey, item.payload);
  },
  onDetailItem: async (detail) => {
    console.log("[DETAIL]", detail.listItemKey, detail.payload);
  },
});

await scraper.run();
