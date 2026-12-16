export function computeCurrentPage(
  begin: { spineItemIndex?: number; pageIndexInSpineItem?: number },
  pagesPerItem: number[],
) {
  if (begin.spineItemIndex === undefined || pagesPerItem.length === 0) return 0;
  let page = 0;
  for (let i = 0; i < begin.spineItemIndex; i++) page += pagesPerItem[i] ?? 0;
  return page + (begin.pageIndexInSpineItem ?? 0) + 1;
}
