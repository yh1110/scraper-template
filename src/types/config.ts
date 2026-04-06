export interface CrawlSelectors {
  list: {
    /** 一覧の1件（カード） */
    item: string;
    /** カード内の詳細への a */
    link: string;
    /** true なら a[title] を優先、なければテキスト */
    useLinkTitleAttr: boolean;
    price: string;
    /** 次ページへの a（無ければ末尾まで） */
    nextPage: string;
  };
  detail: {
    /** 説明文の手前の要素（次の p を説明として取る） */
    descriptionAnchor: string;
    /** 商品情報テーブル */
    productTable: string;
  };
}

export interface CrawlConfig {
  /** Prisma ListItem.source */
  source: string;
  startUrl: string;
  /**
   * 一覧を最大何ページまで辿るか。
   * 省略または `undefined` のときは「次ページ用セレクタにリンクがある限り」最後まで。
   */
  maxListPages?: number;
  /** cheerio: HTTP のみ / playwright: ブラウザ */
  engine: "cheerio" | "playwright";
  /** engine が playwright のとき必須（DOM 安定待ち） */
  playwright?: {
    listWaitSelector: string;
    detailWaitSelector: string;
  };
  selectors: CrawlSelectors;
}
