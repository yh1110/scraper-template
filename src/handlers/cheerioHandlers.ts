import type { createCheerioRouter } from "crawlee";
import { runDetailPageLogic } from "../crawl/runDetailPage.js";
import { runListPageLogic } from "../crawl/runListPage.js";
import type { CheerioDetailHandlerDeps, CheerioListHandlerDeps } from "../types/handlers.js";

export type {
  CheerioDetailHandlerDeps,
  CheerioListHandlerDeps,
} from "../types/handlers.js";

export function attachCheerioListHandler(
  router: ReturnType<typeof createCheerioRouter>,
  deps: CheerioListHandlerDeps,
): void {
  router.addHandler("LIST", async ({ $, request, addRequests }) => {
    const currentPage: number = request.userData?.page ?? 1;
    const listPageUrl = request.loadedUrl ?? request.url;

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

export function attachCheerioDetailHandler(
  router: ReturnType<typeof createCheerioRouter>,
  deps: CheerioDetailHandlerDeps,
): void {
  router.addHandler("DETAIL", async ({ $, request }) => {
    const itemKey = request.userData?.itemKey as string | undefined;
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
