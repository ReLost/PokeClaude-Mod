import { test, expect } from '../tests/kit.ts'
import { run, working } from '../tests/helpers.ts'
import { mount, startedWith } from '../tests/desktop.ts'
import { DEX } from './dex.js'
import { HABITATS, habitatsDone } from './habitats.js'
import { dexPage } from './pokedex.js'
import { BANNER_PIXELS, habitatBanner, habitatColor } from './habitat-art.js'

const CAVE = HABITATS.find((h) => h.key === 'cave')
const caughtAll = (keys: string[]) => Object.fromEntries(keys.map((key) => [key, { seen: 1, caught: 1 }]))

test('every one of the 151 lives in one habitat of the nine, as FireRed sorts them', () => {
  const all = HABITATS.flatMap((h) => h.mons)
  expect(HABITATS.map((h) => h.key)).toEqual(['grassland', 'forest', 'waters-edge', 'sea', 'cave', 'mountain', 'rough-terrain', 'urban', 'rare'])
  expect([...all].sort()).toEqual([...DEX].sort())
  expect(new Set(all).size).toBe(DEX.length)
  expect(CAVE.mons).toContain('zubat')
  expect(HABITATS.find((h) => h.key === 'rare').mons).toEqual(['articuno', 'zapdos', 'moltres', 'mewtwo', 'mew'])
})

test('by habitat the Pokédex turns a habitat to a page, naming it and how many of it are caught', () => {
  const dex = caughtAll(['bulbasaur', 'zubat'])
  const first = dexPage(dex, 200, null, () => null, undefined, { order: 'habitat' })
  expect(first.habitat).toEqual({ key: 'grassland', icon: '🌾', name: 'Grassland', caught: 1, total: 35 })
  expect(first.entries.map((m) => m.key)).toEqual(HABITATS[0].mons)
  expect(first.pages).toBe(9)
  // However little room the tab has, a habitat is one page, not split over two
  const tight = dexPage(dex, 6, null, () => null, undefined, { order: 'habitat' })
  expect(tight.pages).toBe(9)
  expect(tight.entries).toHaveLength(35)
  // Unless its pictures outgrow the budget, as all of Grassland caught in color do
  expect(dexPage(caughtAll(HABITATS[0].mons), 6, null, () => null, undefined, { order: 'habitat' }).pages).toBe(10)
  const cave = dexPage(dex, 200, 'zubat', () => null, undefined, { order: 'habitat' })
  expect(cave.habitat).toMatchObject({ name: 'Cave', caught: 1, total: 8 })
  // Those still to catch, by habitat, leave out a habitat with none left
  expect(dexPage(caughtAll(CAVE.mons), 200, null, () => null, undefined, { show: 'missing', order: 'habitat' }).pages).toBe(8)
  // By number, as before, no habitat named
  expect(dexPage(dex, 200).habitat).toBeNull()
  expect(habitatsDone(caughtAll(CAVE.mons))).toEqual(['cave'])
})

test("the Pokédex tab's order radio row turns it to habitats, kept for the next time", async ($, on) => {
  const { saved } = await startedWith($, on, { mon: 'pikachu', mode: 'trainer', dex: caughtAll(['bulbasaur']) })
  const tab = await mount($, 'pokedex', 'Pokédex')
  expect(JSON.stringify(await tab.drawn())).not.toContain('Grassland')
  await tab.press({ key: 'dex-order-habitat', in: 'dex-order' })
  expect(saved.dexOrder).toBe('habitat')
  expect(JSON.stringify(await tab.drawn())).toContain('🌾 Grassland · 1 of 35 caught')
  // Its scenery under its name, and its mons framed in its color
  const drawn = JSON.stringify(await tab.drawn())
  expect(drawn).toContain(JSON.stringify(habitatColor('grassland')))
  const strip = JSON.parse(drawn, (key, value) => value)
  const svgs: any[] = []
  const walk = (n) => {
    if (!n || typeof n !== 'object') return
    if (n.type === 'Svg' && /viewBox="0 0 \d+ 8"/.test(n.props?.source ?? n.source)) svgs.push(n.props ?? n)
    for (const c of n.children ?? n.props?.children ?? []) walk(c)
  }
  walk(strip)
  // Named, as the desktop draws no picture without its words
  expect(svgs.map((s) => s.alt)).toEqual(['🌾 Grassland'])
})

test('each habitat has scenery of its own and a color of its own', () => {
  const strips = HABITATS.map((h) => habitatBanner(h.key, 120))
  // Every one draws something, none the same as another
  for (const strip of strips) expect(strip).toContain('<path')
  expect(new Set(strips).size).toBe(HABITATS.length)
  expect(new Set(HABITATS.map((h) => habitatColor(h.key))).size).toBeGreaterThan(6)
  expect(strips[0]).toContain('0 0 120 ' + BANNER_PIXELS)
})

test('a habitat complete has Professor Oak say so once, with a Rare Candy, and never twice', async ($, on) => {
  const saved: Record<string, any> = { questing: false, dex: caughtAll(CAVE.mons), journal: [] }
  const { toasts, clock } = await working($, on, saved)
  await clock.advance(61 * 1000)
  expect(toasts.some((toast) => toast.includes('every mon of the 🕳 Cave habitat is in your Pokédex'))).toBe(true)
  expect(saved.bag?.['Rare Candy']).toBe(1)
  expect(saved.habitatsDone).toMatchObject({ told: ['cave'], candied: ['cave'] })
  expect(saved.journal.some((e) => e.kind === 'ribbon' && e.text === 'Every mon of the Cave habitat caught')).toBe(true)
  // Looked at again, as a mode switch has it, it's neither told nor given twice
  await run($, 'mode cozy')
  await clock.advance(61 * 1000)
  await run($, 'mode trainer')
  await clock.advance(61 * 1000)
  expect(toasts.filter((toast) => toast.includes('every mon of the 🕳 Cave habitat')).length).toBe(1)
  expect(saved.bag['Rare Candy']).toBe(1)
})

test('in Cozy mode, which sets items aside, Oak says it and the Rare Candy waits', async ($, on) => {
  const saved: Record<string, any> = { mode: 'cozy', mon: 'pikachu', stats: { pikachu: { xp: 125, caught: true } }, dex: caughtAll(CAVE.mons), journal: [] }
  const { toasts, clock } = await working($, on, saved)
  await clock.advance(61 * 1000)
  expect(toasts.some((toast) => toast.includes('Cave habitat'))).toBe(true)
  expect(saved.habitatsDone).toMatchObject({ told: ['cave'], candied: [] })
  expect(saved.bag?.['Rare Candy'] ?? 0).toBe(0)
})
