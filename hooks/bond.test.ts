import { test, expect } from '../tests/kit.ts'
import { bondLines, keepsakeOf, keepsakesOf, KEEPSAKES_KEPT } from './bond.js'
import { mergedDexEntry } from './dex.js'
import { dexEntryLines } from './texts.js'
import { boxOf } from './card.js'
import { levelAt, xpAt } from './levels.js'
import { recordXp } from './records.js'
import { S } from './state.js'

// The card's bonds, what is kept of a mon let go, and where a kind was first met

const AT = new Date(2026, 4, 1).getTime()
const record = (over: number, friendship = 100) => ({ xp: 8000, caught: true, friendship, together: { ms: 1, turns: 1, days: over, day: '2026-11-15' } })

test('the bonds are the mons out the most days, longest first, and a mon never out is left off', () => {
  const save = {
    stats: {
      gengar: record(120),
      pidgey: record(5),
      abra: { xp: 500, caught: true, friendship: 250 },
      eevee: record(40),
    },
  } as any
  const lines = bondLines(save, boxOf(save))
  expect(lines.map((l) => l.id)).toEqual(['bond:gengar', 'bond:eevee', 'bond:pidgey'])
  expect(lines[0].words).toContain('120 days with you')
  // One day with you reads as one day
  expect(bondLines({ stats: { pidgey: record(1) } } as any, boxOf({ stats: { pidgey: record(1) } } as any))[0].words).toContain('1 day with you')
})

test('a mon let go is kept with its days and the day it went, newest first and never more than the save keeps', () => {
  // The level is worked out from the record's own XP, never asked of it
  const made = keepsakeOf('rattata', { nickname: 'Rat', xp: xpAt(12), together: { ms: 1, turns: 1, days: 9 } } as any, AT)
  expect(made).toEqual({ mon: 'rattata', nickname: 'Rat', days: 9, level: 12, at: AT })
  // A record with nothing counted still makes a keepsake, at no days
  expect(keepsakeOf('pidgey', {} as any, AT).days).toBe(0)
  // A record with no XP of its own still gives the level its kind starts at
  expect(keepsakeOf('pidgey', {} as any, AT).level).toBe(levelAt(recordXp('pidgey', {} as any)))
  // Broken ones are left out, and only so many are kept
  const many = Array.from({ length: KEEPSAKES_KEPT + 5 }, (_, i) => keepsakeOf('pidgey', { level: i } as any, AT + i))
  expect(keepsakesOf([...many, { mon: 'nosuchmon', days: 1, at: AT }, null, { mon: 'pidgey' }])).toHaveLength(KEEPSAKES_KEPT)
  expect(keepsakesOf('broken' as any)).toEqual([])
})

test('the card shows the ones let go under the ones still with you', () => {
  const save = { stats: { gengar: record(30) }, keepsakes: [keepsakeOf('rattata', { level: 12, together: { ms: 1, turns: 1, days: 9 } } as any, AT)] } as any
  const lines = bondLines(save, boxOf(save))
  expect(lines.map((l) => l.id)).toEqual(['bond:gengar', 'kept:rattata:' + AT])
  expect(lines[1].words).toContain('9 days with you')
  expect(lines[1].words).toContain('let go')
})

test('a kind keeps the place it was first met, and one met before the save kept places says nothing of it', () => {
  // The place of the first meeting is never moved by a later one
  const first = mergedDexEntry(undefined, { seen: AT, at: 'Mt. Moon' })
  expect(first.at).toBe('Mt. Moon')
  expect(mergedDexEntry(first, { seen: AT + 1000, at: 'Route 3' }).at).toBe('Mt. Moon')
  S.stats = {}
  S.language = 'en'
  expect(dexEntryLines({ gengar: first }, 'gengar').some((line) => line.includes('Mt. Moon'))).toBe(true)
  // A place a hand-edited save made up is no place at all
  expect(dexEntryLines({ gengar: { seen: AT, at: 'Atlantis' } }, 'gengar').some((line) => line.includes('Atlantis'))).toBe(false)
  expect(dexEntryLines({ gengar: { seen: AT } }, 'gengar').some((line) => line.includes('First seen'))).toBe(true)
})
