import { log } from "crawlee";
import type {
  AddRequestsFn,
  ExtractListFn,
  OnDetailItemFn,
  OnListItemFn,
} from "../types/extract.js";

export async function runListPageLogic(params: {
  $: unknown;
  listPageUrl: string;
  currentPage: number;
  /** 未指定なら次ページリンクがある限り続ける */
  maxListPages: number | undefined;
  source: string;
  extractList: ExtractListFn;
  onListItem: OnListItemFn;
  /** 未指定時は詳細クロールをスキップ */
  onDetailItem: OnDetailItemFn | undefined;
  addRequests: AddRequestsFn;
  logPrefix: string;
}): Promise<void> {
  const {
    $,
    listPageUrl,
    currentPage,
    maxListPages,
    source,
    extractList,
    onListItem,
    onDetailItem,
    addRequests,
    logPrefix,
  } = params;

  const { items, nextPageUrl } = extractList($, listPageUrl);
  log.info(`${logPrefix} LIST page ${currentPage}: ${items.length} items (${listPageUrl})`);

  const detailQueue: { url: string; label: string; userData: object }[] = [];

  for (const row of items) {
    const detailAbsUrl = new URL(row.detailUrl, listPageUrl).href;

    await onListItem({
      source,
      itemKey: row.itemKey,
      listPageUrl,
      pageIndex: currentPage,
      detailUrl: detailAbsUrl,
      payload: row.payload,
    });

    if (onDetailItem) {
      detailQueue.push({
        url: detailAbsUrl,
        label: "DETAIL",
        userData: { itemKey: row.itemKey },
      });
    }
  }

  if (detailQueue.length > 0) {
    await addRequests(detailQueue);
  }

  const withinPageCap = maxListPages === undefined || currentPage < maxListPages;

  if (withinPageCap && nextPageUrl) {
    const nextUrl = new URL(nextPageUrl, listPageUrl).href;
    await addRequests([
      {
        url: nextUrl,
        label: "LIST",
        userData: { page: currentPage + 1 },
      },
    ]);
    log.debug(`${logPrefix} queued next LIST page ${currentPage + 1}`);
  }
}
