import { log } from "crawlee";
import type { ExtractDetailFn, OnDetailItemFn } from "../types/extract.js";

export async function runDetailPageLogic(params: {
  $: unknown;
  detailUrl: string;
  itemKey: string | undefined;
  extractDetail: ExtractDetailFn;
  onDetailItem: OnDetailItemFn;
  logPrefix: string;
}): Promise<void> {
  const { $, detailUrl, itemKey, extractDetail, onDetailItem, logPrefix } = params;

  if (!itemKey) {
    log.warning(`${logPrefix} DETAIL missing itemKey, skip`);
    return;
  }

  const payload = extractDetail($, detailUrl);

  await onDetailItem({
    listItemKey: itemKey,
    detailUrl,
    payload,
  });

  log.info(`${logPrefix} DETAIL done (${detailUrl})`);
}
