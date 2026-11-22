// The desktop pane's top buttons drawn as icons alone, for play/buttons.js: props.buttons are
// the buttons' keys, labels, and tips naming what each opens. Each icon takes its own cells,
// GAP columns between them, right-aligned and wrapping onto lines of as many as fit, so where
// each one is follows from the Client's columns. The pointer over one shows its tip in a chip to
// its left, in place of the icons it covers and as wide as they are, so nothing moves; a click on
// one posts its press. They are words, not Buttons, as the mon's spots are, since a Button keeps
// the pointer's moves over it from the Client.
// The Client grows into the row's free width, so a chip left of the first icon has room.

// No icon under the pointer, and none pressed
const NONE = { over: -1, down: -1 }
// The cells a label takes, roughly: an emoji two, a variation selector none, the rest one
const cellsOf = (text) => [...text].reduce((n, ch) => n + (ch === '️' ? 0 : ch.codePointAt(0) >= 0x1f000 ? 2 : 1), 0)
// The columns between two icons, and the cells an icon takes: its label's, a column more for one
// with words after its icon, like "📓 3", and two at least, as the desktop draws an emoji, ⚙ or
// ⌃ a little wider than it's counted. A Client module imports nothing, as none of the mod's does,
// so play/buttons.js's iconLines counts them again alike, icons.test.ts holding the two to it
const GAP = 2
const widthOf = (label) => Math.max(2, cellsOf(label) + (label.includes(' ') ? 1 : 0))

export default function Icons(props, surface) {
  const { Box, Text } = surface.elements
  const widths = props.buttons.map((b) => widthOf(b.label))
  // The lines, each the buttons' places in the list, as many as fit the columns
  const lines = []
  let used = 0
  for (let i = 0; i < props.buttons.length; i++) {
    if (lines.length > 0 && used + GAP + widths[i] <= surface.columns) {
      lines.at(-1).push(i)
      used += GAP + widths[i]
    } else {
      lines.push([i])
      used = widths[i]
    }
  }
  // Where each icon of a line starts, the line right-aligned
  const startsOf = (line) => {
    let at = surface.columns - (line.reduce((n, i) => n + widths[i], 0) + GAP * (line.length - 1))
    return line.map((i) => {
      const start = at
      at += widths[i] + GAP
      return start
    })
  }
  // The icon at a cell of the region, or -1
  const iconAt = (x, y) => {
    if (y < 0 || y >= lines.length) return -1
    const starts = startsOf(lines[y])
    const k = starts.findIndex((start, j) => x >= start && x < start + widths[lines[y][j]])
    return k === -1 ? -1 : lines[y][k]
  }
  // An event can come before the draw after the last one, so it reads the state as it is now
  const current = () => surface.state ?? NONE
  const set = (next) => {
    const now = current()
    if (next.over !== now.over || next.down !== now.down) surface.setState(next)
  }
  surface.onPointer((e) => {
    const over = e.type === 'leave' ? -1 : iconAt(e.x, e.y)
    if (e.type === 'down' && e.button === 'left') return set({ over, down: over })
    if (e.type === 'up' && e.button === 'left') {
      if (over !== -1 && current().down === over) surface.post({ press: props.buttons[over].key })
      return set({ over, down: -1 })
    }
    set({ over, down: current().down === over ? over : -1 })
  })
  const { over } = surface.state ?? NONE
  const cell = (i) => {
    const { key, label, bold, color } = props.buttons[i]
    return Box({ key: 'cell-' + key, width: widths[i], flexShrink: 0, justifyContent: 'flex-end', children: [Text({ bold, color, children: [label] })] })
  }
  const rows = lines.map((line, l) => Box({ key: 'line-' + l, width: '100%', flexDirection: 'row', justifyContent: 'flex-end', columnGap: GAP, children: lineCells(line) }))
  return Box({ flexDirection: 'column', width: '100%', children: rows })

  // A line's cells, the one under the pointer with its tip in a chip in place of the icons it
  // covers to its left, as wide as they are, so the line keeps its width and nothing moves
  function lineCells(line) {
    const k = line.indexOf(over)
    const tip = props.buttons[over]?.tip
    if (k === -1 || !tip) return line.map(cell)
    const starts = startsOf(line)
    const width = tip.length + 2
    // No wider than the room left of the icon, a gap short of it, so the line keeps its width
    const room = starts[k] - GAP
    if (room < 1) return line.map(cell)
    // As few of the icons before it as the tip needs, else all of them
    const span = (covered) => starts[k] - GAP - starts[k - covered]
    let covered = Math.min(k, 1)
    while (covered < k && span(covered) < width) covered++
    const slot = Math.min(Math.max(width, covered > 0 ? span(covered) : 0), room)
    // The cells don't give way, and the tip, on one line, is cut short only where room runs out
    const chip = Box({ key: 'chip', width: slot, flexShrink: 0, justifyContent: 'flex-end', children: [Box({ flexShrink: 1, minWidth: 0, paddingX: 1, backgroundColor: 'text', children: [Text({ color: 'inverseText', wrap: 'truncate-end', children: [tip] })] })] })
    return [...line.slice(0, k - covered).map(cell), chip, ...line.slice(k).map(cell)]
  }
}
