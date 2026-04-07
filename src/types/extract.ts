export type JsonValue = string | number | boolean | null | JsonObject | JsonArray;
export type JsonObject = { [key: string]: JsonValue };
export type JsonArray = JsonValue[];

/** extractList が返す1件分 */
export interface ExtractedListItem {
  itemKey: string;
  /** 詳細ページの URL（絶対・相対どちらでも可。runListPage 内で絶対化する） */
  detailUrl: string;
  payload: JsonObject;
}

/** onListItem コールバックに渡るデータ */
export interface ListItemCallbackData {
  source: string;
  itemKey: string;
  listPageUrl: string;
  pageIndex: number;
  detailUrl: string;
  payload: JsonObject;
}

/** onDetailItem コールバックに渡るデータ */
export interface DetailItemCallbackData {
  /** 対応する一覧アイテムの itemKey */
  listItemKey: string;
  detailUrl: string;
  payload: JsonObject;
}

export type OnListItemFn = (item: ListItemCallbackData) => Promise<void>;
export type OnDetailItemFn = (detail: DetailItemCallbackData) => Promise<void>;

export type ExtractListFn = (
  $: unknown,
  listPageUrl: string,
) => {
  items: ExtractedListItem[];
  /** 次ページ URL（絶対・相対どちらでも可）。null で終了 */
  nextPageUrl: string | null;
};

export type ExtractDetailFn = ($: unknown, detailUrl: string) => JsonObject;

export type AddRequestsFn = (
  requests: { url: string; label: string; userData?: object }[],
) => Promise<void>;

/** Playwright で一覧・詳細ページの DOM が安定するまで待つセレクタ */
export interface PlaywrightNavigationOptions {
  listWaitSelector: string;
  detailWaitSelector: string;
}
