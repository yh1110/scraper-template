import { log } from "crawlee";
import { crawlRepository } from "../repositories/crawl.repository.js";
import type { AddRequestsFn, ExtractListFn } from "../types/extract.js";

export async function runListPageLogic(params: {
  $: unknown;
  listPageUrl: string;
  currentPage: number;
  /** 未指定なら次ページリンクがある限り続ける */
  maxListPages: number | undefined;
  source: string;
  extractList: ExtractListFn;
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
    addRequests,
    logPrefix,
  } = params;

  const { items, nextRelativeHref } = extractList($, listPageUrl);
  log.info(
    `${logPrefix} LIST page ${currentPage}: ${items.length} items (${listPageUrl})`,
  );

  const detailQueue: { url: string; label: string; userData: object }[] = [];

  for (const row of items) {
    const listItem = await crawlRepository.upsertListItem({
      source,
      itemKey: row.itemKey,
      listPageUrl,
      pageIndex: currentPage,
      payload: row.listPayload,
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

  const withinPageCap =
    maxListPages === undefined || currentPage < maxListPages;

  if (withinPageCap && nextRelativeHref) {
    const nextUrl = new URL(nextRelativeHref, listPageUrl).href;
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
