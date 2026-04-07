import type {
  DetailSelectorConfig,
  FieldSelector,
  ListSelectorConfig,
  SelectorConfig,
} from "../types/config.js";
import type {
  ExtractDetailFn,
  ExtractedListItem,
  ExtractListFn,
  JsonObject,
} from "../types/extract.js";

/**
 * CSS セレクタ設定から extractList / extractDetail を生成するユーティリティ。
 *
 * セレクタで表現できないサイトでは extractList / extractDetail を直接実装してください。
 */
export function buildSelectorExtractor(config: SelectorConfig): {
  extractList: ExtractListFn;
  extractDetail: ExtractDetailFn;
} {
  return {
    extractList: buildExtractList(config.list),
    extractDetail: buildExtractDetail(config.detail),
  };
}

function buildExtractList(sel: ListSelectorConfig): ExtractListFn {
  return ($: unknown, listPageUrl: string) => {
    // biome-ignore lint/suspicious/noExplicitAny: cheerio ルート
    const $root = $ as any;
    const items: ExtractedListItem[] = [];

    $root(sel.item).each((_: number, el: unknown) => {
      const card = $root(el);
      const a = card.find(sel.link).first();
      const href = a.attr("href");
      if (!href) return;

      const title = sel.useLinkTitleAttr ? (a.attr("title") ?? a.text()).trim() : a.text().trim();
      if (!title) return;

      const detailUrl = new URL(href, listPageUrl).href;
      const itemKey = new URL(href, listPageUrl).pathname.replace(/^\/+/, "");

      const payload: JsonObject = { title };
      if (sel.fields) {
        for (const [key, field] of Object.entries(sel.fields)) {
          if (key === "title") continue;
          payload[key] = extractField($root, card, field);
        }
      }

      items.push({ itemKey, detailUrl, payload });
    });

    const nextPageUrl = sel.nextPage ? ($root(sel.nextPage).attr("href") ?? null) : null;

    return { items, nextPageUrl };
  };
}

function buildExtractDetail(sel: DetailSelectorConfig): ExtractDetailFn {
  return ($: unknown) => {
    // biome-ignore lint/suspicious/noExplicitAny: cheerio ルート
    const $root = $ as any;
    const payload: JsonObject = {};

    if (sel.fields) {
      for (const [key, field] of Object.entries(sel.fields)) {
        payload[key] = extractField($root, $root, field);
      }
    }

    if (sel.table) {
      const tableData: Record<string, string> = {};
      $root(`${sel.table} tr`).each((_: number, row: unknown) => {
        const th = $root(row).find("th").first().text().trim();
        const td = $root(row).find("td").first().text().trim();
        if (th) tableData[th] = td;
      });
      payload._table = tableData as unknown as JsonObject;
    }

    return payload;
  };
}

function extractField(
  _$root: unknown,
  // biome-ignore lint/suspicious/noExplicitAny: cheerio element
  context: any,
  field: FieldSelector,
): string {
  const el = context.find(field.selector).first();
  return field.attr ? (el.attr(field.attr) ?? "") : el.text().trim();
}
