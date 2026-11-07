// Spots for a click and a card, for play/: the mons in the desktop's scene, or the
// cells of a grid's row in the Pokédex and the box. It lies over the image in a region of its
// own, which the desktop keeps across the image's redraws, so a click lands however often
// the image moves. props.spots are shares of the width, left to right: a click on one posts
// its press, and the pointer over one shows its card, a few lines, at the region's top.
// The desktop runs every Client of a plugin in one frame and drops them all when one is slow
// to answer, so one region serves a whole row rather than one a cell.
// On the desktop the region that takes the pointer is as tall as what this draws, while the
// Client's own box, as tall as the spot, clips it. A height of 100% resolves to nothing
// there, so this draws taller than any spot and lets the box cut it to size.
const FILL_ROWS = 200
// No spot under the pointer, and none pressed
const NONE = { over: -1, down: -1 }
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
    const over = e.type === 'leave' ? -1 : props.spots.findIndex((s) => at >= s.left && at <= s.right)
    if (e.type === 'down' && e.button === 'left') return set({ over, down: over })
    if (e.type === 'up' && e.button === 'left') {
      if (over !== -1 && current().down === over) surface.post({ press: props.spots[over].press })
      return set({ over, down: -1 })
    }
    set({ over, down: current().down === over ? over : -1 })
  })
  // A spot with no card shows nothing as the pointer comes, a press its only sign
  const spot = props.spots[state.over]
  if (!spot || spot.card.length === 0) return Box({ width: '100%', height: FILL_ROWS })
  const margin = Math.max(0, Math.min(Math.floor(spot.left * surface.columns), surface.columns - 30))
  const card = Box({
    flexDirection: 'column',
    alignSelf: 'flex-start',
    marginLeft: margin,
    paddingX: 1,
    backgroundColor: 'text',
    children: spot.card.map((line) => Text({ color: 'inverseText', children: [line] })),
  })
  return Box({ width: '100%', height: FILL_ROWS, flexDirection: 'column', children: [card] })
}
