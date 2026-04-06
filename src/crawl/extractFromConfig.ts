import type { Prisma } from "@prisma/client";
import type { CrawlSelectors } from "../types/config.js";
import type {
  ExtractDetailFn,
  ExtractListFn,
  ListItemForPersistence,
} from "../types/extract.js";

/** `crawlConfig.selectors` から一覧用 extractor を生成 */
export function buildExtractList(sel: CrawlSelectors["list"]): ExtractListFn {
  return ($: unknown, listPageUrl: string) => {
    // biome-ignore lint/suspicious/noExplicitAny: cheerio ルート
    const $root = $ as any;
    const items: ListItemForPersistence[] = [];

    $root(sel.item).each((_: number, el: unknown) => {
      const card = $root(el);
      const a = card.find(sel.link).first();
      const href = a.attr("href");
      if (!href) return;

      const title = sel.useLinkTitleAttr
        ? (a.attr("title") ?? a.text()).trim()
        : a.text().trim();
      if (!title) return;

      const price = card.find(sel.price).first().text().trim();
      const detailAbsUrl = new URL(href, listPageUrl).href;
      const itemKey = new URL(href, listPageUrl).pathname.replace(/^\/+/, "");

      const listPayload = { title, price } satisfies Prisma.JsonObject;
      items.push({ itemKey, detailAbsUrl, listPayload });
    });

    const nextRelativeHref = $root(sel.nextPage).attr("href") ?? null;
    return { items, nextRelativeHref };
  };
}

/** `crawlConfig.selectors` から詳細用 extractor を生成 */
export function buildExtractDetail(
  sel: CrawlSelectors["detail"],
): ExtractDetailFn {
  return ($: unknown) => {
    // biome-ignore lint/suspicious/noExplicitAny: cheerio ルート
    const $root = $ as any;

    const description = $root(sel.descriptionAnchor)
      .next("p")
      .first()
      .text()
      .trim();
    const productInformation: Record<string, string> = {};

    $root(`${sel.productTable} tr`).each((_: number, row: unknown) => {
      const th = $root(row).find("th").first().text().trim();
      const td = $root(row).find("td").first().text().trim();
      if (th) productInformation[th] = td;
    });

    const payload = {
      description,
      productInformation,
    } satisfies Prisma.JsonObject;
    return payload;
  };
}
