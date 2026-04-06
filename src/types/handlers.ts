import type { ExtractDetailFn, ExtractListFn, PlaywrightNavigationOptions } from "./extract.js";

export interface CheerioListHandlerDeps {
  maxListPages: number | undefined;
  source: string;
  extractList: ExtractListFn;
  logPrefix: string;
}

export interface CheerioDetailHandlerDeps {
  extractDetail: ExtractDetailFn;
  logPrefix: string;
}

export interface PlaywrightListHandlerDeps {
  maxListPages: number | undefined;
  source: string;
  extractList: ExtractListFn;
  logPrefix: string;
  navigation: PlaywrightNavigationOptions;
}

export interface PlaywrightDetailHandlerDeps {
  extractDetail: ExtractDetailFn;
  logPrefix: string;
  navigation: Pick<PlaywrightNavigationOptions, "detailWaitSelector">;
}
