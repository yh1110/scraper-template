export interface DemoListRow {
  itemKey: string;
  title: string;
  price: string;
  detailAbsUrl: string;
}

/**
 * books.toscrape.com 一覧用（デモ）。本番サイトではセレクタと URL 解決を差し替える。
 * 引数 `$` は Crawlee / cheerio の境界のため明示的に緩い型にしている。
 */
export function extractDemoList(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- cheerio ルート型の CJS/ESM 差を吸収
  $: any,
  listPageUrl: string,
): { items: DemoListRow[]; nextRelativeHref: string | null } {
  const items: DemoListRow[] = [];

  $("article.product_pod").each((_: number, el: unknown) => {
    const card = $(el);
    const a = card.find("h3 a").first();
    const href = a.attr("href");
    const title = (a.attr("title") ?? a.text()).trim();
    const price = card.find("p.price_color").first().text().trim();
    if (!href || !title) return;

    const detailAbsUrl = new URL(href, listPageUrl).href;
    const itemKey = new URL(href, listPageUrl).pathname.replace(/^\/+/, "");

    items.push({ itemKey, title, price, detailAbsUrl });
  });

  const nextRelativeHref = $("ul.pager li.next a").attr("href") ?? null;

  return { items, nextRelativeHref };
}

/**
 * books.toscrape.com 詳細用（デモ）
 */
export function extractDemoDetail(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- cheerio ルート型の CJS/ESM 差を吸収
  $: any,
): Record<string, unknown> {
  const description = $("#product_description").next("p").first().text().trim();
  const productInformation: Record<string, string> = {};

  $("table.table.table-striped tr").each((_: number, row: unknown) => {
    const th = $(row).find("th").first().text().trim();
    const td = $(row).find("td").first().text().trim();
    if (th) productInformation[th] = td;
  });

  return {
    description,
    productInformation,
  };
}
