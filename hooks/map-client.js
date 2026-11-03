// The map's places to point at and click, for play/tabs.js: a region laid over the map's
// picture, which fills the region's width, props.spots each place's dot as shares of the
// picture's width and height, and props.aspect its height over its width. The pointer over a
// dot shows its name at the region's top left, and a click on it posts its press. The region
// is as wide and as tall as the picture, so where the pointer is needs no pixels; before its
// first layout a row is taken as ROW_CELLS cells high. With props.debug the region says where
// it finds the pointer.
// As touch-client.js, it draws taller than the picture and lets its box cut it to size.

const FILL_ROWS = 200
const ROW_CELLS = 2
// How near a dot the pointer counts as on it, as a share of the picture's width
const NEAR = 0.04
// No place under the pointer, and none pressed
const NONE = { over: -1, down: -1, at: null, cell: '' }

export default function MapSpots(props, surface) {
  const { Box, Text } = surface.elements
  // Where the pointer is, as shares of the picture's width and height
  const shareAt = (e) => {
    const columns = Math.max(1, surface.columns)
    const rows = surface.rows > 0 ? surface.rows : (columns * props.aspect) / ROW_CELLS
    return [(e.fine?.x ?? e.x + 0.5) / columns, (e.fine?.y ?? e.y + 0.5) / rows]
  }
  // The place whose dot is nearest, near enough, or -1
  const placeAt = ([x, y]) => {
    let best = -1
    let bestDistance = NEAR
    props.spots.forEach((spot, i) => {
      const distance = Math.hypot(spot.x - x, (spot.y - y) * props.aspect)
      if (distance < bestDistance) [best, bestDistance] = [i, distance]
    })
    return best
  }
  // An event can come before the draw after the last one, so it reads the state as it is now
  const current = () => surface.state ?? NONE
  const set = (next) => {
    const now = current()
    if (next.over !== now.over || next.down !== now.down || (props.debug && next.cell !== now.cell)) surface.setState(next)
  }
  surface.onPointer((e) => {
    const at = e.type === 'leave' ? null : shareAt(e)
    const cell = (e.fine?.x ?? e.x).toFixed(1) + ',' + (e.fine?.y ?? e.y).toFixed(1)
    const over = at ? placeAt(at) : -1
    if (e.type === 'down' && e.button === 'left') return set({ over, down: over, at, cell })
    if (e.type === 'up' && e.button === 'left') {
      if (over !== -1 && current().down === over) surface.post({ press: props.spots[over].press })
      return set({ over, down: -1, at, cell })
    }
    set({ over, down: current().down === over ? over : -1, at, cell })
  })
  const state = surface.state ?? NONE
  const spot = props.spots[state.over]
  const debug = props.debug && state.at ? ' · ' + state.at.map((share) => share.toFixed(2)).join(', ') + ' · cell ' + state.cell + ' of ' + surface.columns + '×' + surface.rows : ''
  if (!spot && !debug) return Box({ width: '100%', height: FILL_ROWS })
  const chip = Box({ alignSelf: 'flex-start', paddingX: 1, backgroundColor: 'text', children: [Text({ color: 'inverseText', children: [(spot ? spot.name : '') + debug] })] })
  return Box({ width: '100%', height: FILL_ROWS, flexDirection: 'column', children: [chip] })
}
