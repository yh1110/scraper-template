import * as cheerio from "cheerio";
import type { createPlaywrightRouter } from "crawlee";
import { runDetailPageLogic } from "../crawl/runDetailPage.js";
import { runListPageLogic } from "../crawl/runListPage.js";
import type { PlaywrightDetailHandlerDeps, PlaywrightListHandlerDeps } from "../types/handlers.js";

export type {
  PlaywrightDetailHandlerDeps,
  PlaywrightListHandlerDeps,
} from "../types/handlers.js";

export function attachPlaywrightListHandler(
  router: ReturnType<typeof createPlaywrightRouter>,
  deps: PlaywrightListHandlerDeps,
): void {
  router.addHandler("LIST", async ({ page, request, addRequests }) => {
    const currentPage: number = request.userData?.page ?? 1;
    const listPageUrl = request.loadedUrl ?? request.url;

    await page.waitForSelector(deps.navigation.listWaitSelector, {
      timeout: 30_000,
    });
    const html = await page.content();
    const $ = cheerio.load(html);

    await runListPageLogic({
      $,
      listPageUrl,
      currentPage,
      maxListPages: deps.maxListPages,
      source: deps.source,
      extractList: deps.extractList,
      onListItem: deps.onListItem,
      onDetailItem: deps.onDetailItem,
      addRequests,
      logPrefix: deps.logPrefix,
    });
  });
}

export function attachPlaywrightDetailHandler(
  router: ReturnType<typeof createPlaywrightRouter>,
  deps: PlaywrightDetailHandlerDeps,
): void {
  router.addHandler("DETAIL", async ({ page, request }) => {
    const itemKey = request.userData?.itemKey as string | undefined;

    await page.waitForSelector(deps.navigation.detailWaitSelector, {
      timeout: 30_000,
    });
    const html = await page.content();
    const $ = cheerio.load(html);
    const detailUrl = request.loadedUrl ?? request.url;

    await runDetailPageLogic({
      $,
      detailUrl,
      itemKey,
      extractDetail: deps.extractDetail,
      onDetailItem: deps.onDetailItem,
      logPrefix: deps.logPrefix,
    });
  });
}
