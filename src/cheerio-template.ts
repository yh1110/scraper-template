import {
  CheerioCrawler,
  createCheerioRouter,
  log,
} from "crawlee";
import type { Prisma } from "@prisma/client";
import * as cheerio from "cheerio";
import { DEMO_BOOKS_BASE, DEMO_SOURCE_ID } from "./constants.js";
import { extractDemoDetail, extractDemoList } from "./demo-books-extract.js";
import { prisma } from "./prisma.js";
import type { ListDetailTemplateOptions } from "./types.js";

/**
 * CheerioCrawler テンプレート:
 * - LIST: 一覧を解析 → ListItem を upsert → 各詳細 URL を DETAIL としてキュー
 * - LIST: 次ページがあれば LIST を継続（ページネーション）
 * - DETAIL: 詳細を解析 → DetailContent を upsert
 */
export async function runCheerioListDetailTemplate(
  options: ListDetailTemplateOptions = {},
): Promise<void> {
  const maxListPages = options.maxListPages ?? 2;
  const source = options.source ?? DEMO_SOURCE_ID;

  const router = createCheerioRouter();

  router.addHandler("LIST", async ({ $, request, addRequests }) => {
    const currentPage: number = request.userData?.page ?? 1;
    const listPageUrl = request.loadedUrl ?? request.url;

    const { items, nextRelativeHref } = extractDemoList($, listPageUrl);
    log.info(
      `[template/cheerio] LIST page ${currentPage}: ${items.length} items (${listPageUrl})`,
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
      log.debug(`[template/cheerio] queued next LIST page ${currentPage + 1}`);
    }
  });

  router.addHandler("DETAIL", async ({ $, request }) => {
    const listItemId = request.userData?.listItemId as string | undefined;
    if (!listItemId) {
      log.warning("[template/cheerio] DETAIL missing listItemId, skip");
      return;
    }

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

    log.info(`[template/cheerio] DETAIL saved (${detailUrl})`);
  });

  const crawler = new CheerioCrawler({
    requestHandler: router,
    maxConcurrency: 3,
    requestHandlerTimeoutSecs: 60,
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
