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
export const buttonRowCells = (buttons) => buttons.reduce((n, b) => n + entryCells(b), 0) + Math.max(0, buttons.length - 1)
