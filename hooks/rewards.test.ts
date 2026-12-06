import { test, expect } from '../tests/kit.ts'
import { ANSWERED, BAND, PANE, run, startedWith, toastsOf } from '../tests/helpers.ts'
import { cardHtml, cardSummary, themesOpen, trainerStats, unlocksIn } from './card.js'
import { metLevel } from './dex.js'
import { emblemSvg } from './emblem.js'
import { legendFlash, legendShake, legendSparkles } from './legendcome.js'
import { levelForXp, TOP_LEVEL, TRAINER_LEVELS } from './trainerlevel.js'

// The streak's weekends told, a legend's coming, the legends on the Trainer Card, and the
// Trainer levels past the Challenge's, each a look

const NOON = new Date(2026, 10, 5, 12).getTime()
const caught = (...mons: string[]) => Object.fromEntries(mons.map((mon) => [mon, { seen: 1, caught: NOON }]))

test('Professor Oak tells once a run is on that a weekend off never breaks the streak, and the Today line and the card say so', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const saved: Record<string, any> = { mon: 'pikachu', showAll: true, stats: { pikachu: { xp: 8000, caught: true } }, streak: { run: 3, best: 3, last: '2026-11-04' } }
  const { clock } = await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.turn.complete(ANSWERED)
  await clock.advance(1000)
  expect(saved.streak.run).toBe(4)
  expect(saved.loreTold).toContain('streak')
  expect(await run($, 'today')).toContain('🔥 4 days of work in a row. A weekend off never breaks it, and a weekend day worked counts too.')
  const row = cardSummary(saved, NOON).rows.find(([label]) => label === 'Work streak')
  expect(row?.[1]).toBe('4 days, best 4 · a weekend off never breaks it')
})

test('a legend comes in a flash and a shake, sparkling in its color, told as legendary, and Oak says a word of it once', { timeoutMs: 60000 }, async ($, on) => {
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mon: 'pikachu', debug: true, stats: { pikachu: { xp: 8000, caught: true } } }
  const { clock } = await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await run($, 'wild mew')).toBe('A wild Mew is on its way.')
  for (let k = 0; k < 8 && !toasts.some((line) => line.startsWith('⚡')); k++) await clock.advance(5000)
  expect(toasts.find((line) => line.startsWith('⚡'))).toMatch(/^⚡ A legendary Mew \(Lv\. \d+\) appeared!/)
  expect(saved.loreTold).toContain('legend:mew')
  // The flash fades out, the shake stops, and the sparkles twinkle in its color a while
  expect(legendFlash(0)).toBeGreaterThan(0.5)
  expect(legendFlash(6)).toBe(0)
  expect(legendShake(0)).toEqual([-1, 0])
  expect(legendShake(12)).toEqual([0, 0])
  const box = { left: 20, right: 30, top: 6, bottom: 16 }
  expect(legendSparkles(0, 'zapdos', box).map((s) => s.colors.s)).toContain(0xf2c230)
  expect(legendSparkles(40, 'zapdos', box)).toEqual([])
})

test('the Trainer Card has ribbons for the three birds and all five legends, and a Legends section with when each was caught', { timeoutMs: 60000 }, async ($, on) => {
  const birds = trainerStats({ dex: caught('zapdos', 'articuno', 'moltres') })
  expect(unlocksIn(birds).ribbons).toContain('Legendary Birds Ribbon')
  expect(unlocksIn(birds).ribbons).not.toContain('Legend Hunter Ribbon')
  expect(unlocksIn(trainerStats({ dex: caught('zapdos', 'articuno', 'moltres', 'mewtwo', 'mew') })).ribbons).toContain('Legend Hunter Ribbon')
  const dex = { mew: { seen: 1, caught: NOON, story: 'Came on answered turn 1500' }, zapdos: { seen: 1 } }
  const saved: Record<string, any> = { mon: 'pikachu', showAll: true, trainer: 'Ash', stats: { pikachu: { xp: 8000, caught: true } }, dex }
  const { clock } = await startedWith($, on, saved, NOON)
  const tab = await $.ui.mount({ ...PANE, requestId: 'card', surface: 'desktop' })
  await clock.advance(100)
  expect(JSON.stringify(await tab.drawn())).toContain('"label":"▸ ⚡ Legends · 1 / 5  ✨"')
  await tab.press({ key: 'card-fold-legends', in: 'card-fold-legends' })
  await clock.advance(100)
  const drawn = JSON.stringify(await tab.drawn())
  // The day it was caught, and nothing of how it came
  expect(drawn).toContain('✓ Mew · caught Nov 5, 2026')
  expect(drawn).not.toContain('Came on answered turn 1500')
  expect(drawn).toContain('· Zapdos · seen, not caught yet')
  expect(drawn).toContain('· ??? · not met yet')
  expect(saved.cardSeen).toContain('legend:mew')
})

test('Trainer levels go on to 20, each a look, wild mons no stronger past Lv. 10', () => {
  expect(TOP_LEVEL).toBe(20)
  expect(TRAINER_LEVELS.filter((l) => l.reward).map((l) => l.level)).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20])
  expect([levelForXp(1200), levelForXp(3564), levelForXp(12000)]).toEqual([10, 13, 20])
  expect(metLevel('pidgey', 20, () => 0)).toBe(metLevel('pidgey', 10, () => 0))
  expect(themesOpen(10)).toEqual(['red', 'blue', 'yellow', 'gold'])
  expect(themesOpen(17)).toEqual(['red', 'blue', 'yellow', 'gold', 'green', 'silver', 'crystal'])
  // The emblem grows on: a gold rim, a halo, gems, and rainbow sparkles
  expect(emblemSvg(11)).not.toContain('#ffc83d')
  expect(emblemSvg(12)).toContain('#ffc83d')
  expect(emblemSvg(15)).toContain('#fff3b0')
  expect(emblemSvg(18)).toContain('#4fc3f7')
  expect(emblemSvg(20)).toContain('#ff5252')
  expect(cardHtml({ trainerLevel: 20 }, NOON)).toContain('🏆 Pokémon Master')
  expect(cardHtml({ trainerLevel: 19 }, NOON)).not.toContain('🏆 Pokémon Master')
})

test('levels reached past the Challenge at once are told together, in one toast and one word from Oak, their outfits with them', { timeoutMs: 60000 }, async ($, on) => {
  on('turn.complete', () => ({ text: '' }))
  const toasts = toastsOf(on)
  const saved: Record<string, any> = { mon: 'pikachu', trainerLevel: 10, showAll: false, turnsTotal: 3000, outfitsTold: [], stats: { pikachu: { xp: 8000, caught: true } } }
  const { clock } = await startedWith($, on, saved, NOON)
  await $.ui.mount({ ...BAND, surface: 'terminal' })
  await $.turn.complete(ANSWERED)
  for (let k = 0; k < 3; k++) await clock.advance(31000)
  expect(saved.trainerLevel).toBe(13)
  expect(toasts).toContain('🎓 Trainer Lv. 13! New for you: 🎨 The Green card theme, 🏅 A gold rim for your emblem, and 👕 Lime, magenta, and cyan for your clothes.')
  expect(toasts.filter((line) => line.startsWith('🎓'))).toHaveLength(1)
  expect(saved.oakNews ?? []).not.toContain('lore:outfit:neon')
  expect(saved.outfitsTold).toContain('neon')
  // The themes the levels bring open with them, one to come said so
  await run($, 'card theme green')
  expect(saved.cardTheme).toBe('green')
  expect(await run($, 'card theme silver')).toBe('🔒 The Silver theme comes at Trainer Lv. 14.')
})
