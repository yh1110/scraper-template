import { prisma } from "@lib/prisma";
import type { Prisma } from "@prisma/client";

/** 一覧行（ListItem）と詳細（DetailContent）の永続化 */
export const crawlRepository = {
  async upsertListItem(params: {
    source: string;
    itemKey: string;
    listPageUrl: string;
    pageIndex: number;
    payload: Prisma.JsonObject;
  }) {
    const { source, itemKey, listPageUrl, pageIndex, payload } = params;
    return prisma.listItem.upsert({
      where: {
        source_itemKey: { source, itemKey },
      },
      create: {
        source,
        itemKey,
        listPageUrl,
        pageIndex,
        payload,
      },
      update: {
        listPageUrl,
        pageIndex,
        payload,
      },
    });
  },

  async upsertDetailContent(params: {
    listItemId: string;
    detailUrl: string;
    payload: Prisma.JsonObject;
  }) {
    const { listItemId, detailUrl, payload } = params;
    return prisma.detailContent.upsert({
      where: { listItemId },
      create: {
        listItemId,
        detailUrl,
        payload,
      },
      update: {
        detailUrl,
        payload,
        fetchedAt: new Date(),
      },
    });
  },
};
