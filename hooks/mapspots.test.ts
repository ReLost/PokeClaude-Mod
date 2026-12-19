import { test, expect } from '../tests/kit.ts'
import MapSpots from './map-client.js'
import { mapSpots } from './map-art.js'

// A Client's surface drawing plain objects, its pointer and state kept by hand
function surfaceOf(columns: number) {
  const el = (type: string) => (props) => ({ type, ...props })
  const surface: Record<string, any> = {
    columns,
    state: undefined,
    posted: [],
    elements: { Box: el('Box'), Text: el('Text') },
    setState: (next) => void (surface.state = next),
    post: (data) => void surface.posted.push(data),
    onPointer: (fn) => void (surface.pointer = fn),
  }
  return surface
}
const nameShown = (tree) => tree.children?.[0]?.children?.[0]?.children?.[0] ?? null

test("the map names the place under the pointer and picks the one clicked, by the region's own rows", () => {
  const spots = mapSpots().map(({ i, ...spot }) => ({ ...spot, press: 'travel-pick-' + i }))
  const props = { spots, aspect: 306 / 360 }
  // Over 45 columns, a row two cells high: Route 1's dot, at 0.23 and 0.75 of the picture, is in column 10, row 14
  const surface = surfaceOf(45)
  expect(nameShown(MapSpots(props, surface))).toBe(null)
  surface.pointer({ type: 'move', x: 10, y: 14 })
  expect(nameShown(MapSpots(props, surface))).toBe('🌿 Route 1')
  // Far from any dot, nothing
  surface.pointer({ type: 'move', x: 0, y: 0 })
  expect(nameShown(MapSpots(props, surface))).toBe(null)
  surface.pointer({ type: 'down', button: 'left', x: 10, y: 14 })
  surface.pointer({ type: 'up', button: 'left', x: 10, y: 14 })
  expect(surface.posted).toEqual([{ press: 'travel-pick-0' }])
  // Laid out, the region's own rows tell where the pointer is: 82 by 26, Route 11 at 0.75, 0.65
  const laid = surfaceOf(82)
  laid.rows = 26
  MapSpots(props, laid)
  laid.pointer({ type: 'move', x: 61, y: 17 })
  expect(nameShown(MapSpots(props, laid))).toBe('🌿 Route 11')
  surface.pointer({ type: 'leave', x: 10, y: 14 })
  expect(nameShown(MapSpots(props, surface))).toBe(null)
})
