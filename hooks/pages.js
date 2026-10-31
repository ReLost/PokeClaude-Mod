// Items in pages of at most fit each, the sizes of a page's items within budget, so the
// tree a pane draws of a page stays under its limit. A page has one item at least.
export function pagesWithin(items, fit, sizeOf, budget) {
  const pages = [[]]
  let size = 0
  for (const item of items) {
    const length = sizeOf(item)
    if (pages.at(-1).length > 0 && (pages.at(-1).length >= fit || size + length > budget)) {
      pages.push([])
      size = 0
    }
    pages.at(-1).push(item)
    size += length
  }
  return pages
}
