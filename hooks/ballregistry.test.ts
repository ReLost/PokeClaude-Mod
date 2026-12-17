import { test, expect } from '../tests/kit.ts'
import { run } from '../tests/helpers.ts'
import { mount, startedWith, textOf } from '../tests/desktop.ts'
import { KURT_BALL_NAMES } from './apricorns.js'
import { itemSvg } from './item-icons.js'
import { ballRegistry } from './labwork.js'
import { xpAt } from './levels.js'
import { notedBall } from './texts.js'

// The ball registry in Professor Oak's Lab, from 1.4.7: the Box's mons by the ball each rests in,
// Kurt's seven balls to gather, and the ball rack on the lab's wall once all are in the Box

const record = (ball?: string) => ({ xp: xpAt(10), caught: true, ...(ball ? { ball } : {}) })
// A Box of mons, each in the ball given, none noted for null
const boxOf = (balls: (string | null)[]) => Object.fromEntries(['pikachu', 'rattata', 'pidgey', 'spearow', 'zubat', 'geodude', 'oddish', 'bellsprout', 'venonat', 'meowth', 'psyduck', 'mankey'].slice(0, balls.length).map((name, i) => [name, record(balls[i] ?? undefined)]))

test('the registry counts the balls most first, a tie in the balls\' order, and the kinds of Kurt\'s among them, all seven hanging the rack', () => {
  expect(ballRegistry(['Level Ball', 'Poké Ball', 'Ultra Ball', 'Poké Ball', 'Great Ball'])).toEqual({
    counts: [{ ball: 'Poké Ball', n: 2 }, { ball: 'Great Ball', n: 1 }, { ball: 'Ultra Ball', n: 1 }, { ball: 'Level Ball', n: 1 }],
    kurt: ['Level Ball'],
    rack: false,
  })
  expect(ballRegistry([...KURT_BALL_NAMES, 'Poké Ball']).rack).toBe(true)
  expect(ballRegistry([])).toEqual({ counts: [], kurt: [], rack: false })
})

test("a ball's faded icon is grey, kept apart from its own", () => {
  const faded = itemSvg('Love Ball', { faded: true })
  expect(faded).not.toBe(itemSvg('Love Ball'))
  expect(itemSvg('Love Ball')).toContain('#f08ab8')
  expect(faded).not.toContain('#f08ab8')
  // Every ink a grey, its red, green and blue alike
  const inks = faded.match(/#[0-9a-f]{6}/g) ?? []
  expect(inks.length).toBeGreaterThan(0)
  expect(inks.every((ink) => ink.slice(1, 3) === ink.slice(3, 5) && ink.slice(3, 5) === ink.slice(5, 7))).toBe(true)
  expect(itemSvg('Love Ball', { faded: true })).toBe(faded)
})

test("the Lab's ball registry, folded under the rating, counts the Box by ball, Kurt's balls faded till held, the old mons said to be in Poké Balls", { timeoutMs: 60000 }, async ($, on) => {
  const stats = boxOf([null, null, null, null, null, null, null, null, 'Ultra Ball', 'Ultra Ball', 'Level Ball'])
  await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', mon: 'pikachu', stats, tabsOpen: ['lab-balls'] })
  const lab = await mount($, 'lab', "Professor Oak's Lab", 80)
  const drawn = JSON.stringify(await lab.drawn())
  const text = textOf(await lab.drawn())
  expect(drawn).toContain('▾ ⚪ BALL REGISTRY')
  expect(text).toContain('11 mons in your Box rest in 3 kinds of balls.')
  expect(text.indexOf('Ultra Ball')).toBeLessThan(text.indexOf('Level Ball'))
  expect(text).toContain("Kurt's balls in your Box: 1 of 7")
  expect(text).toContain('Old mons, caught before their ball was noted, count as Poké Balls.')
  expect(text).not.toContain('🏆')
  expect(drawn).not.toContain('#b07840')
})

test("with every ball of Kurt's in the Box the registry's frame is gold, it says so, and the rack hangs under the lab's window", { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', mon: 'pikachu', stats: boxOf(['Poké Ball', ...KURT_BALL_NAMES]), tabsOpen: ['lab-balls'] })
  const lab = await mount($, 'lab', "Professor Oak's Lab", 80)
  const drawn = JSON.stringify(await lab.drawn())
  const text = textOf(await lab.drawn())
  expect(text).toContain("Kurt's balls in your Box: 7 of 7")
  expect(text).toContain("🏆 Every ball of Kurt's in your Box! Professor Oak hangs a ball rack on his wall.")
  expect(text).not.toContain('Old mons')
  expect(drawn).toContain('#b07840')
})

test("a ball a broken save holds that is no ball's name is none noted, counted as a Poké Ball", () => {
  expect([5, true, {}, '', null, undefined].map((ball) => notedBall({ ball }))).toEqual([null, null, null, null, null, null])
  expect(notedBall({ ball: 'Lure Ball' })).toBe('Lure Ball')
  expect(notedBall(undefined)).toBeNull()
})

test("the mon on show keeps its ball as the session starts, so a Box of no other old mon says nothing of them, and the terminal tells the registry in a line", { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', mon: 'pikachu', stats: boxOf([null, 'Ultra Ball', 'Great Ball']), tabsOpen: ['lab-balls'] })
  const text = textOf(await (await mount($, 'lab', "Professor Oak's Lab", 80)).drawn())
  expect(text).toContain('3 mons in your Box rest in 3 kinds of balls.')
  expect(text).not.toContain('Old mons')
  expect(await run($, 'lab')).toContain('⚪ Poké Ball 1, Great Ball 1, Ultra Ball 1')
})

test("a Box of one ball says so, with no row of Kurt's before he gave his box", { timeoutMs: 60000 }, async ($, on) => {
  await startedWith($, on, { trainerLevel: 10, showAll: false, mode: 'trainer', mon: 'pikachu', stats: boxOf(['Poké Ball', 'Poké Ball']), tabsOpen: ['lab-balls'] })
  const text = textOf(await (await mount($, 'lab', "Professor Oak's Lab", 80)).drawn())
  expect(text).toContain('Your Box holds one kind of ball: Poké Ball.')
  expect(text).not.toContain("Kurt's balls")
})
