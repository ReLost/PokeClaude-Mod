import { test, expect } from '../tests/kit.ts'
import { labSpots } from './lab-art.js'
import { orangeOf } from './orange.js'
import { sketchTurn } from './play/sketching.js'
import { nextSketch, sketchesOf, traceyHere, trialScenes } from './sketch.js'
import { sketchCard, sketchRows, trialCard } from './sketch-art.js'
import { SPRITES } from './frames.js'
import { S } from './state.js'
import { roomOf, SCENE } from '../tests/labscene.ts'

const DAY = 24 * 60 * 60 * 1000
const NOON = new Date(2026, 11, 22, 12).getTime()
const DRAKE_AT = NOON - 2 * DAY
const WON = { set: '2026-12-01', ivy: 1, arrived: [], crew: { drake: { at: DRAKE_AT, mon: 'lapras' } } }

// Tracey's state set for fn, put back after
function withTracey(orange: Record<string, any> | null, fn: () => Promise<void> | void, cozy = false) {
  const before = { orange: S.orange, cozy: S.cozy, sketchedDay: S.sketchedDay }
  S.orange = orangeOf(orange)
  S.cozy = cozy
  S.sketchedDay = null
  return Promise.resolve(fn()).finally(() => Object.assign(S, before))
}

test('Tracey comes to the lab once Drake is beaten, never in Cozy mode', async () => {
  await withTracey(null, () => expect(traceyHere()).toBe(false))
  await withTracey({ ...WON, crew: {} }, () => expect(traceyHere()).toBe(false))
  await withTracey(WON, () => expect(traceyHere()).toBe(true))
  await withTracey(WON, () => expect(traceyHere()).toBe(false), true)
})

test('he sketches the kinds caught since he came first, then the rest by when they were first caught', () => {
  const dex = {
    pikachu: { seen: 1, caught: 100 },
    onix: { seen: 1, caught: 50 },
    lapras: { seen: 1, caught: DRAKE_AT + 1000 },
    marill: { seen: 1, caught: DRAKE_AT + 500 },
    mew: { seen: 1 },
  }
  expect(nextSketch([], dex, DRAKE_AT)).toBe('marill')
  expect(nextSketch([{ key: 'marill', day: 'a' }], dex, DRAKE_AT)).toBe('lapras')
  expect(nextSketch([{ key: 'marill', day: 'a' }, { key: 'lapras', day: 'b' }], dex, DRAKE_AT)).toBe('onix')
  expect(nextSketch(['marill', 'lapras', 'onix', 'pikachu'].map((key) => ({ key, day: 'a' })), dex, DRAKE_AT)).toBe(null)
  // A saved sketchbook keeps each kind once, the first, and drops what isn't a kind shown
  expect(sketchesOf({ drawn: [{ key: 'onix', day: 'a' }, { key: 'onix', day: 'b' }, { key: 'not-a-mon', day: 'c' }, null, { key: 'mew' }] })).toEqual([{ key: 'onix', day: 'a' }])
  for (const wrong of [null, 'garbage', 7, [], { a: 1 }, { drawn: 'garbage' }]) expect(sketchesOf(wrong)).toEqual([])
})

test('one sketch a day of work, saved, the day sketched read no more in the session', async () => {
  const store: Record<string, any> = { dex: { onix: { seen: 1, caught: 50 }, pikachu: { seen: 1, caught: 100 } } }
  let reads = 0
  let now = NOON
  const $ = { clock: { now: async () => now }, store: { get: async (key: string) => (reads++, store[key]), set: async (key: string, value: unknown) => void (store[key] = value) } }
  await withTracey(WON, async () => {
    await sketchTurn($)
    expect(store.sketches.drawn).toEqual([{ key: 'onix', day: '2026-12-22' }])
    const read = reads
    await sketchTurn($)
    expect(reads).toBe(read)
    expect(store.sketches.drawn.length).toBe(1)
    now += DAY
    await sketchTurn($)
    expect(store.sketches.drawn.map((one: { key: string }) => one.key)).toEqual(['onix', 'pikachu'])
    // A day another session sketched already gives none more here
    now += DAY
    S.sketchedDay = null
    store.sketches = { drawn: [...store.sketches.drawn, { key: 'mew', day: '2026-12-24' }] }
    await sketchTurn($)
    expect(store.sketches.drawn.length).toBe(3)
  })
  // A save that fails is tried again the next turn, and a sketch this session has no picture for stays
  const kept: Record<string, any> = { dex: store.dex, sketches: { drawn: [{ key: 'not-a-mon', day: '2026-12-20' }] } }
  let fails = true
  const shaky = { clock: { now: async () => NOON }, store: { get: async (key: string) => kept[key], set: async (key: string, value: unknown) => { if (fails) throw new Error('busy'); kept[key] = value } } }
  await withTracey(WON, async () => {
    await expect(sketchTurn(shaky)).rejects.toThrow('busy')
    fails = false
    await sketchTurn(shaky)
  })
  expect(kept.sketches.drawn).toEqual([{ key: 'not-a-mon', day: '2026-12-20' }, { key: 'onix', day: '2026-12-22' }])
  // Before the Orange League, nothing is read or sketched
  const none: Record<string, any> = {}
  await withTracey(null, async () => {
    await sketchTurn({ ...$, store: { get: async (key: string) => none[key], set: async (key: string, value: unknown) => void (none[key] = value) } })
  })
  expect(none.sketches).toBeUndefined()
})

test("the trials won have a scene each, by the mon that won, Danny's race only once run, Luana's with the buddy known", async () => {
  const won = (mon: string, more = {}) => ({ at: DRAKE_AT, mon, ...more })
  const crew = { cissy: won('zapdos'), danny: won('doduo'), luana: won('doduo', { buddy: 'gengar' }), drake: won('hooh') }
  await withTracey({ ...WON, crew }, () => {
    expect(trialScenes().map((one: { key: string }) => one.key)).toEqual(['cissy', 'danny', 'luana', 'drake'])
    expect(trialScenes()[1]).toMatchObject({ mon: 'doduo', raced: false, buddy: null })
    expect(trialScenes()[2].buddy).toBe('gengar')
    const cards = trialScenes().map((one: Record<string, any>) => trialCard(one))
    expect(cards.every((card: { svg: string; size: number[] }) => card.svg.startsWith('<svg') && card.size[0] === 76)).toBe(true)
  })
  await withTracey({ ...WON, crew, stages: { danny: { steps: 10, ice: true, runs: 5, wins: 2 } } }, () => expect(trialScenes()[1].raced).toBe(true))
  const danny = { key: 'danny', mon: 'doduo', buddy: null, raced: false }
  expect(trialCard(danny).svg).not.toBe(trialCard({ ...danny, raced: true }).svg)
  // A mon this session has no picture for leaves its place bare
  expect(trialCard({ ...danny, key: 'rudy', mon: 'not-a-mon' }).svg).toContain('<svg')
})

test("a sketch is its sprite in pencil: as big, its outline a hard line, on a card of paper; Tracey stands at his easel", () => {
  for (const name of ['pikachu', 'onix', 'lapras']) {
    const rows = sketchRows(name)
    const sprite = SPRITES[name].variants.default.idle[0].rows
    expect(rows.length).toBe(sprite.length)
    expect(rows.every((row: string, y: number) => row.length === sprite[y].length && /^[.LMSP]*$/.test(row))).toBe(true)
    // Its top pixel is outline
    const top = rows.findIndex((row: string) => /[^.]/.test(row))
    expect(rows[top].replaceAll('.', '')).toMatch(/^L+$/)
    expect(sketchCard(name).size).toEqual([SPRITES[name].width + 4, SPRITES[name].height + 4])
  }
  const tracey = { sketch: 'lapras' }
  expect(labSpots({ ...SCENE, tracey }).map((spot: { thing: string }) => spot.thing)).toContain('tracey')
  expect(labSpots(SCENE).map((spot: { thing: string }) => spot.thing)).not.toContain('tracey')
  expect(roomOf({ tracey }).front).not.toBe(roomOf().front)
  expect(roomOf({ tracey }).front).not.toBe(roomOf({ tracey: { sketch: null } }).front)
})
