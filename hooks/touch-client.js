// Spots for a click and a card, for play/: the mons in the desktop's scene, or the
// cells of a grid's row in the Pokédex and the box. It lies over the image in a region of its
// own, which the desktop keeps across the image's redraws, so a click lands however often
// the image moves. props.spots are shares of the width, left to right: a click on one posts
// its press, and the pointer over one shows its card, a few lines, at the region's top. Given
// props.rows, the rows the picture takes (and props.columns, the columns it was asked to take, as a
// picture squeezed into a narrower region is as much shorter), a spot may span a share of its height too, top to
// bottom, as the Ranch's meadow has its mons all over it; the first spot a click is in takes it.
// The desktop runs every Client of a plugin in one frame and drops them all when one is slow
// to answer, so one region serves a whole row rather than one a cell.
// On the desktop the region that takes the pointer is as tall as what this draws, while the
// Client's own box, as tall as the spot, clips it. A height of 100% resolves to nothing
// there, so this draws taller than any spot and lets the box cut it to size.
const FILL_ROWS = 200
// No spot under the pointer, and none pressed; a spot kept by its press, not its place in the
// list, as the Ranch's are made again in another order as its mons walk past each other
const NONE = { over: null, down: null }
// The cells a line takes, roughly: an emoji two, a variation selector none, the rest one
const cellsOf = (text) => [...text].reduce((n, ch) => n + (ch === '️' ? 0 : ch.codePointAt(0) >= 0x1f000 ? 2 : 1), 0)
const widest = (lines) => Math.max(0, ...lines.map(cellsOf))
// The cells between a card's two columns, and its padding either side
const COLUMN_GAP = 2
const CARD_PADDING = 2
// A card's lines as they fit the region: one under another, or, too many for a short picture, as
// a small mon's is, side by side in two columns half as tall; failing that, as many as fit, the
// last an ellipsis
function cardColumns(lines, rows, columns) {
  if (rows === 0 || lines.length <= rows) return [lines.map((line) => cutTo(line, columns - CARD_PADDING))]
  const half = Math.ceil(lines.length / 2)
  const two = [lines.slice(0, half), lines.slice(half)]
  if (half <= rows && widest(two[0]) + COLUMN_GAP + widest(two[1]) + CARD_PADDING <= columns) return two
  return [[...lines.slice(0, Math.max(0, rows - 1)), '…'].map((line) => cutTo(line, columns - CARD_PADDING))]
}
// A line cut short with an ellipsis where it would run past room cells, so it never wraps
function cutTo(line, room) {
  if (room <= 0 || cellsOf(line) <= room) return line
  let cut = ''
  for (const ch of line) {
    if (cellsOf(cut + ch) > room - 1) break
    cut += ch
  }
  return cut.trimEnd() + '…'
}
export default function Touch(props, surface) {
  const { Box, Text } = surface.elements
  const state = surface.state ?? NONE
  // An event can come before the draw after the last one, so it reads the state as it is
  // now, not as it was drawn
  const current = () => surface.state ?? NONE
  const set = (next) => {
    const now = current()
    if (next.over !== now.over || next.down !== now.down) surface.setState(next)
  }
  surface.onPointer((e) => {
    const at = (e.fine?.x ?? e.x + 0.5) / Math.max(1, surface.columns)
    // The picture's rows as the region was laid out over it, whatever the desktop's line height;
    // not laid out yet, or as tall as this draws, the rows it was asked to take, a picture drawn
    // narrower than it was asked for, as a pane narrower than it is, as much shorter
    const fit = props.columns && surface.columns ? Math.min(1, surface.columns / props.columns) : 1
    const tall = surface.rows > 0 && surface.rows < FILL_ROWS ? surface.rows : props.rows * fit
    const down = props.rows ? (e.fine?.y ?? e.y + 0.5) / tall : 0.5
    const over = e.type === 'leave' ? null : props.spots.find((s) => at >= s.left && at <= s.right && down >= (s.top ?? 0) && down <= (s.bottom ?? 1))?.press ?? null
    if (e.type === 'down' && e.button === 'left') return set({ over, down: over })
    if (e.type === 'up' && e.button === 'left') {
      if (over !== null && current().down === over) surface.post({ press: over })
      return set({ over, down: null })
    }
    set({ over, down: current().down === over ? over : null })
  })
  // A spot with no card shows nothing as the pointer comes, a press its only sign
  const spot = props.spots.find((s) => s.press === state.over)
  if (!spot || spot.card.length === 0) return Box({ width: '100%', height: FILL_ROWS })
  const shown = cardColumns(spot.card, surface.rows, surface.columns)
  const width = shown.reduce((sum, lines) => sum + widest(lines), 0) + COLUMN_GAP * (shown.length - 1) + CARD_PADDING
  const margin = Math.max(0, Math.min(Math.floor(spot.left * surface.columns), surface.columns - width))
  const card = Box({
    flexDirection: 'row',
    columnGap: COLUMN_GAP,
    alignSelf: 'flex-start',
    marginLeft: margin,
    paddingX: 1,
    backgroundColor: 'text',
    children: shown.map((lines) => Box({ flexDirection: 'column', children: lines.map((line) => Text({ color: 'inverseText', children: [line] })) })),
  })
  return Box({ width: '100%', height: FILL_ROWS, flexDirection: 'column', children: [card] })
}
