// Label and value rows for the desktop, each label in a column as wide as the widest and two
// more, so the values line up in its proportional font, as padding with spaces doesn't

import { cellsOf } from '../cells.js'

export function labelRows({ Box, Text }, rows) {
  const width = Math.max(0, ...rows.map(([label]) => cellsOf(label))) + 2
  const row = ([label, value]) => Box({ flexDirection: 'row', children: [Box({ width, flexShrink: 0, children: [Text({ children: [label] })] }), Text({ children: [value] })] })
  return Box({ flexDirection: 'column', children: rows.map(row) })
}
