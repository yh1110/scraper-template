import type {
  ExtractDetailFn,
  ExtractListFn,
  OnDetailItemFn,
  OnListItemFn,
  PlaywrightNavigationOptions,
} from "./extract.js";

export interface CheerioListHandlerDeps {
  maxListPages: number | undefined;
  source: string;
  extractList: ExtractListFn;
  onListItem: OnListItemFn;
  onDetailItem: OnDetailItemFn | undefined;
  logPrefix: string;
}

export interface CheerioDetailHandlerDeps {
  extractDetail: ExtractDetailFn;
  onDetailItem: OnDetailItemFn;
  logPrefix: string;
}

export interface PlaywrightListHandlerDeps {
  maxListPages: number | undefined;
  source: string;
  extractList: ExtractListFn;
  onListItem: OnListItemFn;
  onDetailItem: OnDetailItemFn | undefined;
  logPrefix: string;
  navigation: PlaywrightNavigationOptions;
}

export interface PlaywrightDetailHandlerDeps {
  extractDetail: ExtractDetailFn;
  onDetailItem: OnDetailItemFn;
  logPrefix: string;
  navigation: Pick<PlaywrightNavigationOptions, "detailWaitSelector">;
}
