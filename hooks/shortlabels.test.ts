import { test, expect } from '../tests/kit.ts'
import Buttons from './buttons-client.js'
import { xpAt } from './levels.js'
import { PANE, startedWith } from '../tests/helpers.ts'

// A Client's surface drawing plain objects
function surfaceOf(columns: number) {
  const el = (type: string) => (props) => ({ type, ...props })
  return { columns, state: undefined, elements: { Box: el('Box'), Button: el('Button'), Text: el('Text') }, post: () => {}, onPointer: () => {} }
}
const labels = (tree) => JSON.stringify(tree).match(/"label":"[^"]*"/g)

const ROW = [
  { key: 'up', label: '▲', plain: true },
  { key: 'show', label: 'Show', frame: 'inactive' },
  { key: 'moves', label: '⚔ Moves', short: '⚔', frame: 'inactive' },
  { key: 'buddy', label: '☆ Buddy', short: '☆', frame: 'inactive' },
  { key: 'assign', label: '🤝 Agent', short: '🤝', frame: 'inactive' },
]

test('a row with room shows its full labels, a narrow one the short ones, and one not laid out yet the full ones', () => {
  expect(labels(Buttons({ buttons: ROW }, surfaceOf(80)))).toEqual(['"label":"▲"', '"label":"Show"', '"label":"⚔ Moves"', '"label":"☆ Buddy"', '"label":"🤝 Agent"'])
  expect(labels(Buttons({ buttons: ROW }, surfaceOf(30)))).toEqual(['"label":"▲"', '"label":"Show"', '"label":"⚔"', '"label":"☆"', '"label":"🤝"'])
  expect(labels(Buttons({ buttons: ROW }, surfaceOf(0)))).toContain('"label":"⚔ Moves"')
})

test('a group keeps its entries on one line together, the row wrapping between groups alone, and counts them all for room', () => {
  const group = { group: [{ text: '🌷 Flower bed', bold: true }, { key: 'on', label: '● On', short: '●' }, { key: 'off', label: '○ Off', short: '○' }] }
  const row: any = Buttons({ buttons: [group, group] }, surfaceOf(80))
  expect(row.flexWrap).toBe('wrap')
  expect(row.children).toHaveLength(2)
  expect(row.children[0]).toMatchObject({ type: 'Box', flexDirection: 'row', flexWrap: 'wrap', flexShrink: 1 })
  expect(row.children[0].children.map((child) => child.children?.[0] ?? child.label)).toEqual(['🌷 Flower bed', '● On', '○ Off'])
  // Too narrow for every label in its groups, the short ones
  expect(labels(Buttons({ buttons: [group, group] }, surfaceOf(30)))).toEqual(['"label":"●"', '"label":"○"', '"label":"●"', '"label":"○"'])
})

test('the Party rows name their moves, buddy, and agent buttons, with an icon alone for a narrow row', async ($, on) => {
  const FULL = { value: 100, at: 0 }
  const stats = { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true }, dratini: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } }
  const saved: Record<string, any> = { mon: 'haunter', stats, partyPicks: ['dratini'], showAll: true }
  const { clock } = await startedWith($, on, saved, 0)
  const tab = await $.ui.mount({ ...PANE, requestId: 'party', surface: 'desktop' })
  await clock.advance(100)
  const drawn = JSON.stringify(await tab.drawn())
  for (const [label, short] of [['⚔ Moves', '⚔'], ['☆ Buddy', '☆'], ['🤝 Agent', '🤝']]) {
    expect(drawn).toContain('"label":"' + label + '","short":"' + short + '"')
  }
})

test("a framed button keeps its emoji inside the frame, but for one with emojiOut, as the Trainer Card's 🎨, which has it before", () => {
  const framed = Buttons({ buttons: [{ key: 'notes', label: '📜 Notes', frame: 'inactive' }] }, surfaceOf(80))
  expect(labels(framed)).toEqual(['"label":"📜 Notes"'])
  const out = Buttons({ buttons: [{ key: 'look-edit', label: '🎨 Change look', frame: 'warning', emojiOut: true }] }, surfaceOf(80))
  expect(labels(out)).toEqual(['"label":"Change look"'])
  expect(JSON.stringify(out)).toContain('{"type":"Text","children":["🎨"]}')
})
