// The Today strip's line, for play/today.js: its words and the ▾ or ▴ after them as one place to
// click, a press anywhere on it posting props.press, so a click on the words unfolds the strip as
// one on the arrow does. The arrow lights up while the pointer is over the line, and the words
// are cut short at the region's edge rather than wrapping.
const NONE = { over: false, down: false }
export default function Strip(props, surface) {
  const { Box, Text } = surface.elements
  const state = surface.state ?? NONE
  // An event can come before the draw after the last one, so it reads the state as it is now
  const current = () => surface.state ?? NONE
  const set = (next) => {
    const now = current()
    if (next.over !== now.over || next.down !== now.down) surface.setState(next)
  }
  surface.onPointer((e) => {
    // A pointer held from a press reaches here past the edges too, where it no longer counts
    const over = e.type !== 'leave' && e.y >= 0 && e.x >= 0 && (surface.columns === 0 || e.x < surface.columns) && (surface.rows === 0 || e.y < surface.rows)
    if (e.type === 'down' && e.button === 'left') return set({ over, down: over })
    if (e.type === 'up' && e.button === 'left') {
      if (over && current().down) surface.post({ press: props.press })
      return set({ over, down: false })
    }
    set({ over, down: current().down })
  })
  return Box({
    flexDirection: 'row',
    columnGap: 1,
    children: [
      Box({ flexShrink: 1, minWidth: 0, children: [Text({ dimColor: props.dim, bold: props.bold, wrap: 'truncate-end', children: [props.text] })] }),
      Box({ flexShrink: 0, children: [Text({ bold: state.over, dimColor: !state.over, children: [props.arrow] })] }),
    ],
  })
}
