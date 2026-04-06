import type { Prisma } from "@prisma/client";

/** 一覧1行分。Prisma の list payload にそのまま渡す想定 */
export interface ListItemForPersistence {
  itemKey: string;
  detailAbsUrl: string;
  listPayload: Prisma.JsonObject;
}

export type ExtractListFn = (
  $: unknown,
  listPageUrl: string,
) => {
  items: ListItemForPersistence[];
  nextRelativeHref: string | null;
};

export type ExtractDetailFn = ($: unknown) => Prisma.JsonObject;

export type AddRequestsFn = (
  requests: { url: string; label: string; userData?: object }[],
) => Promise<void>;

/** Playwright で一覧・詳細ページ到達を待つセレクタ */
export interface PlaywrightNavigationOptions {
  listWaitSelector: string;
  detailWaitSelector: string;
}
