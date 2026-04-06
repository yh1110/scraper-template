#!/usr/bin/env node
import { Command } from "commander";
import "./env.js";
import { runCrawl } from "./runCrawl.js";

const program = new Command();

program
  .name("scraper-template")
  .description("一覧→詳細クローラ（設定は src/crawlConfig.ts）")
  .option(
    "--max-pages <n>",
    "一覧の最大ページ数（省略時は crawlConfig。未設定なら最終ページまで）",
  )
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

await runCrawl({
  ...(opts.maxPages !== undefined
    ? { maxListPages: Number(opts.maxPages) }
    : {}),
  ...(opts.startUrl ? { startUrl: opts.startUrl } : {}),
  ...(opts.engine === "cheerio" || opts.engine === "playwright"
    ? { engine: opts.engine }
    : {}),
});
