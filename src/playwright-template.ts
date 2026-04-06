import { prisma } from "@lib/prisma";
import type { Prisma } from "@prisma/client";
import * as cheerio from "cheerio";
import { createPlaywrightRouter, log, PlaywrightCrawler } from "crawlee";
import { DEMO_BOOKS_BASE, DEMO_SOURCE_ID } from "./constants.js";
import { extractDemoDetail, extractDemoList } from "./demo-books-extract.js";
import type { ListDetailTemplateOptions } from "./types.js";

/**
 * PlaywrightCrawler テンプレート:
 * Cheerio 版と同じキュー設計。描画が必要なサイトでは `page` で待機・操作してから HTML を渡す。
 * ブラウザ未導入の環境では `pnpm exec playwright install` が必要。
 */
export async function runPlaywrightListDetailTemplate(
  options: ListDetailTemplateOptions = {},
): Promise<void> {
  const maxListPages = options.maxListPages ?? 2;
  const source = options.source ?? DEMO_SOURCE_ID;

  const router = createPlaywrightRouter();

  router.addHandler("LIST", async ({ page, request, addRequests }) => {
    const currentPage: number = request.userData?.page ?? 1;
    const listPageUrl = request.loadedUrl ?? request.url;

    await page.waitForSelector("article.product_pod", { timeout: 30_000 });
    const html = await page.content();
    const $ = cheerio.load(html);

    const { items, nextRelativeHref } = extractDemoList($, listPageUrl);
    log.info(
      `[template/playwright] LIST page ${currentPage}: ${items.length} items (${listPageUrl})`,
    );

    const detailQueue: { url: string; label: string; userData: object }[] = [];

    for (const row of items) {
      const listPayload = {
        title: row.title,
        price: row.price,
      } satisfies Prisma.JsonObject;

      const listItem = await prisma.listItem.upsert({
        where: {
          source_itemKey: { source, itemKey: row.itemKey },
        },
        create: {
          source,
          itemKey: row.itemKey,
          listPageUrl,
          pageIndex: currentPage,
          payload: listPayload,
        },
        update: {
          listPageUrl,
          pageIndex: currentPage,
          payload: listPayload,
        },
      });

      detailQueue.push({
        url: row.detailAbsUrl,
        label: "DETAIL",
        userData: { listItemId: listItem.id },
      });
    }

    if (detailQueue.length > 0) {
      await addRequests(detailQueue);
    }

    if (currentPage < maxListPages && nextRelativeHref) {
      const nextUrl = new URL(nextRelativeHref, listPageUrl).href;
      await addRequests([
        {
          url: nextUrl,
          label: "LIST",
          userData: { page: currentPage + 1 },
        },
      ]);
      log.debug(`[template/playwright] queued next LIST page ${currentPage + 1}`);
    }
  });

  router.addHandler("DETAIL", async ({ page, request }) => {
    const listItemId = request.userData?.listItemId as string | undefined;
    if (!listItemId) {
      log.warning("[template/playwright] DETAIL missing listItemId, skip");
      return;
    }

    await page.waitForSelector("table.table.table-striped", {
      timeout: 30_000,
    });
    const html = await page.content();
    const $ = cheerio.load(html);

    const detailUrl = request.loadedUrl ?? request.url;
    const raw = extractDemoDetail($);
    const detailPayload = raw as Prisma.JsonObject;

    await prisma.detailContent.upsert({
      where: { listItemId },
      create: {
        listItemId,
        detailUrl,
        payload: detailPayload,
      },
      update: {
        detailUrl,
        payload: detailPayload,
        fetchedAt: new Date(),
      },
    });

    log.info(`[template/playwright] DETAIL saved (${detailUrl})`);
  });

  const crawler = new PlaywrightCrawler({
    requestHandler: router,
    maxConcurrency: 2,
    requestHandlerTimeoutSecs: 120,
    headless: true,
  });

  try {
    await crawler.run([
      {
        url: `${DEMO_BOOKS_BASE}/`,
        label: "LIST",
        userData: { page: 1 },
      },
    ]);
  } finally {
    await prisma.$disconnect();
  }
}
