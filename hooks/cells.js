// The columns text and buttons take on the desktop, roughly, for laying out what has to fit
// beside something else: an emoji two, a variation selector none, the rest one; a button as
// buttons-client.js draws it, its label and a native button's two more, or a frame's four; a
// row of its entries, words bare, a column between two

export const cellsOf = (text) => [...text].reduce((n, ch) => n + (ch.codePointAt(0) >= 0x1f000 ? 2 : ch.codePointAt(0) === 0xfe0f ? 0 : 1), 0)
const entryCells = (b) => cellsOf(b.text ?? b.label) + (b.text !== undefined || b.plain ? 0 : b.frame ? 4 : 2)
export const buttonCells = (label) => entryCells({ label })
// The column buttons-client.js lays a tipBelow button out in: its tip's width, or its label's and
// a cell more for an emoji drawn wider than counted, whichever is wider
export const tipColumn = (tip, label) => Math.max(cellsOf(tip), cellsOf(label) + 1) + 2
// The rows words take wrapped at their spaces to width columns, as the desktop wraps a line, a
// word longer than a whole row broken across rows
export function wrappedRows(text, columns) {
  const width = Math.max(1, columns)
  let rows = 1
  let used = 0
  for (const word of text.split(' ')) {
    const cells = cellsOf(word)
    if (used > 0 && used + 1 + cells > width) {
      rows += 1
      used = 0
    }
    used += (used > 0 ? 1 : 0) + cells
    for (; used > width; used -= width) rows += 1
  }
  return rows
}
// The lines items wrap into within width columns, whole, each line starting afresh, as a wrapping
// row lays them out, each item's cells the column after it among them; one line, empty, for none
export function wrapLines(items, cellsOfItem, width) {
  const lines = [[]]
  let used = 0
  for (const item of items) {
    const cells = cellsOfItem(item)
    if (used > 0 && used + cells > width) {
      lines.push([])
      used = 0
    }
    lines.at(-1).push(item)
    used += cells
  }
  return lines
}
export const buttonRowCells = (buttons) => buttons.reduce((n, b) => n + entryCells(b), 0) + Math.max(0, buttons.length - 1)
