import { test, expect } from '../tests/kit.ts'
import { HOUR, PANE, startedWith } from '../tests/helpers.ts'
import { xpAt } from './levels.js'
import { dexPage } from './pokedex.js'
import { levelProgress } from './trainerlevel.js'
import { clampX, leadFloor } from './layout.js'
import { S } from './state.js'
import { DEX } from './dex.js'

// The Pokédex shown all, the missing, or the caught; the way to the next Trainer level; and the
// Box's button counting the mons in it ready to evolve

const FULL = { value: 100, at: 0 }

test('the Pokédex shows all its mons, only those still to catch, or only those caught, saying so when there are none', () => {
  const dex = { bulbasaur: { seen: 1, caught: 1 }, ivysaur: { seen: 1 } }
  const keys = (show: string, of = dex) => dexPage(of, 200, null, () => null, undefined, { show }).entries.map((m) => m.key)
  expect(keys('all').slice(0, 2)).toEqual(['bulbasaur', 'ivysaur'])
  expect(keys('caught')).toEqual(['bulbasaur'])
  expect(keys('missing')).not.toContain('bulbasaur')
  expect(keys('missing')).toContain('ivysaur')
  const every = Object.fromEntries(DEX.map((key) => [key, { seen: 1, caught: 1 }]))
  expect(keys('missing', every)).toEqual([])
  expect(dexPage(every, 200, null, () => null, undefined, { show: 'missing' }).pages).toBe(1)
})

test("the Pokédex's filter is pressed, kept for every session, and draws the mons it shows", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = { mon: 'haunter', showAll: true, stats: { haunter: { xp: xpAt(30), food: FULL, happiness: FULL, caught: true } }, dex: { haunter: { seen: 1, caught: 1 } } }
  const { clock } = await startedWith($, on, saved, HOUR)
  const tab = await $.ui.mount({ ...PANE, requestId: 'pokedex', surface: 'desktop' })
  await clock.advance(100)
  expect(JSON.stringify(await tab.drawn())).toContain('dex-filter-missing')
  await tab.press({ key: 'dex-filter-caught', in: 'dex-filter' })
  expect(saved.dexShow).toBe('caught')
  await clock.advance(100)
  const drawn = JSON.stringify(await tab.drawn())
  expect(drawn).toContain('Haunter')
  expect(drawn).not.toContain('#001')
})

test("the lead walks the whole strip while no party mon, ball, or friend's partner stands there, as a buddy does its row", () => {
  const was = { crew: S.crew, party: S.party, visitor: S.visitor, crewWidth: S.crewWidth, columns: S.columns, mon: S.mon, x: S.x }
  try {
    Object.assign(S, { crew: [], party: [], visitor: null, crewWidth: 60, columns: 120, mon: 'pikachu' })
    expect(leadFloor()).toBe(0)
    S.crew = [{ id: 1, mon: 'abra', outAt: 0 }]
    expect(leadFloor()).toBe(60)
    // Left of them as one comes out, it walks back rather than jumping
    S.x = 10
    clampX()
    expect(S.x).toBe(10)
  } finally {
    Object.assign(S, was)
  }
})

test('the way to the next Trainer level shows as a bar, the XP left, and what it brings, and nothing at the top', () => {
  expect(levelProgress(13, 3564)).toBe('▰▰▰▰▰▰▰▱▱▱  236 XP to Lv. 14: 🎨 The Silver card theme')
  expect(levelProgress(1, 0)).toMatch(/^▱{10}  Catch a wild mon for Lv\. 2: /)
  expect(levelProgress(20, 20000)).toBeNull()
})

test("the Box's button counts the mons in it that can evolve now, the one on show aside", { timeoutMs: 60000 }, async ($, on) => {
  const saved: Record<string, any> = {
    mon: 'haunter', showAll: true, paneButtons: true,
    stats: { haunter: { xp: xpAt(40), food: FULL, happiness: FULL, caught: true }, charmander: { xp: xpAt(20), caught: true }, squirtle: { xp: xpAt(10), caught: true } },
  }
  const { clock } = await startedWith($, on, saved, HOUR)
  const view = await $.ui.mount({ ...PANE, requestId: 'pokemon', surface: 'desktop', viewport: { columns: 200, rows: 60 }, props: { ...PANE.props, bodyColumns: 200 } })
  await clock.advance(1000)
  expect(JSON.stringify(await view.drawn())).toContain('📦 Box (✨1)')
})
