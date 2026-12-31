export type Page<Item> = {
  items: Item[];
  /** Starts at 1. */
  page: number;
  pageCount: number;
  /** Items on all pages. */
  totalCount: number;
};

/** An empty list still has one, empty page. */
export function countPages(totalCount: number, pageSize: number) {
  return Math.max(1, Math.ceil(totalCount / pageSize));
}

/**
 * Loads one page. A page past the end, e.g. after its last item was removed,
 * becomes the last one.
 */
export async function loadPage<Item>({
  page,
  pageSize,
  count,
  load,
}: {
  page: number;
  pageSize: number;
  count: () => Promise<number>;
  load: (offset: number, limit: number) => Promise<Item[]>;
}): Promise<Page<Item>> {
  const [totalCount, items] = await Promise.all([
    count(),
    load((page - 1) * pageSize, pageSize),
  ]);
  const pageCount = countPages(totalCount, pageSize);

  if (page > pageCount) {
    return {
      items: await load((pageCount - 1) * pageSize, pageSize),
      page: pageCount,
      pageCount,
      totalCount,
    };
  }
  return { items, page, pageCount, totalCount };
}

/**
 * Page numbers to show: the first, the last and those around the current one.
 * "gap" stands for the skipped pages; at most 7 entries in total.
 */
export function visiblePages(page: number, pageCount: number) {
  const all = Array.from({ length: pageCount }, (_, index) => index + 1);
  if (pageCount <= 7) {
    return all;
  }
  if (page <= 4) {
    return [...all.slice(0, 5), "gap" as const, pageCount];
  }
  if (page >= pageCount - 3) {
    return [1, "gap" as const, ...all.slice(-5)];
  }
  return [1, "gap" as const, page - 1, page, page + 1, "gap" as const, pageCount];
}
