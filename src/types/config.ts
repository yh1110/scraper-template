import type { ExtractDetailFn, ExtractListFn, OnDetailItemFn, OnListItemFn } from "./extract.js";

export interface FieldSelector {
  selector: string;
  /** 省略時はテキストコンテンツを取得 */
  attr?: string;
}

export interface ListSelectorConfig {
  /** 一覧1件のルート要素 */
  item: string;
  /** カード内の詳細リンク */
  link: string;
  /** 次ページへの a 要素（省略時はページネーションなし） */
  nextPage?: string;
  /** true なら a[title] を優先、なければテキスト */
  useLinkTitleAttr?: boolean;
  /** 追加フィールド。key が payload のキーになる */
  fields?: Record<string, FieldSelector>;
}

export interface DetailSelectorConfig {
  /** 任意フィールド */
  fields?: Record<string, FieldSelector>;
  /** テーブル行を { th: td } 形式で自動取得する場合にセレクタを指定 */
  table?: string;
}

export interface SelectorConfig {
  list: ListSelectorConfig;
  detail: DetailSelectorConfig;
}

export interface ScraperConfig {
  /** クローラー識別子（ログや利用者側 DB での区別に使う） */
  source: string;
  startUrl: string;
  /**
   * 一覧を最大何ページまで辿るか。
   * 省略時は nextPageUrl がある限り最後まで取得する。
   */
  maxListPages?: number;
  /** cheerio: HTTP のみ / playwright: ブラウザ */
  engine: "cheerio" | "playwright";
  /** engine が playwright のとき必須 */
  playwright?: {
    listWaitSelector: string;
    detailWaitSelector: string;
  };
  extractList: ExtractListFn;
  extractDetail: ExtractDetailFn;
  /** 一覧アイテムが見つかるたびに逐次呼ばれる */
  onListItem: OnListItemFn;
  /**
   * 詳細ページが取得されるたびに呼ばれる。
   * 省略時は詳細クロールを行わない。
   */
  onDetailItem?: OnDetailItemFn;
  /** Crawlee の crawler オプションを上書きする場合に指定 */
  crawlerOptions?: {
    maxConcurrency?: number;
    requestHandlerTimeoutSecs?: number;
  };
}
