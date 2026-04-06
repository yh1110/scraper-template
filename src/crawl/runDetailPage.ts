import { log } from "crawlee";
import { crawlRepository } from "../repositories/crawl.repository.js";
import type { ExtractDetailFn } from "../types/extract.js";

export async function runDetailPageLogic(params: {
  $: unknown;
  detailUrl: string;
  listItemId: string | undefined;
  extractDetail: ExtractDetailFn;
  logPrefix: string;
}): Promise<void> {
  const { $, detailUrl, listItemId, extractDetail, logPrefix } = params;

  if (!listItemId) {
    log.warning(`${logPrefix} DETAIL missing listItemId, skip`);
    return;
  }

  const detailPayload = extractDetail($);

  await crawlRepository.upsertDetailContent({
    listItemId,
    detailUrl,
    payload: detailPayload,
  });

  log.info(`${logPrefix} DETAIL saved (${detailUrl})`);
}
