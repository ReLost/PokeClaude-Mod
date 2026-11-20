import { test, expect } from '../tests/kit.ts'
import { nodesOf, propsOf, run, startedWith as startedInTerminal } from '../tests/helpers.ts'
import { clientIn, mount, startedWith, textOf } from '../tests/desktop.ts'
import { DEX } from './dex.js'
import { dayKey } from './journal.js'
import { stillSvg } from './paint.js'

// In Free and Cozy mode the partner may be any gen 1 mon: under the three starters the welcome
// lists every one, a page at a time as the Pokédex does, the one clicked framed with a button to
// choose it. Trainer mode keeps the three, and Pikachu's secret.
const LIMIT = 100000
const MARGIN = 5000
const sizeOf = (tree) => JSON.stringify(tree).length
const labelsIn = async (view, key: string) => (await clientIn(view, key)).props.buttons.map((b) => b.label)
// The row of the list whose spots press press
const rowWith = async (view, press: string) => {
  const row = nodesOf(await view.drawn()).find((n) => n.type === 'Client' && propsOf(n).props?.spots?.some((s) => s.press === press))
  return row ? (row.key ?? propsOf(row).key) : null
}
const pageOf = async (view) => textOf(await view.drawn()).match(/Page (\d+) of (\d+)/).slice(1).map(Number)

// A save with no mon, its welcome on the desktop taken to the partner's step in mode
async function atStarters($, on, mode: string, extra: Record<string, unknown> = {}) {
  const started = await startedWith($, on, { mode: 'trainer', mon: null, stats: null, ...extra })
  const view = await mount($, 'pokemon', 'Pokémon')
  await view.press({ key: 'welcome-mode-' + mode, in: 'welcome-mode' })
  await view.press({ key: 'welcome-next-oak', in: 'welcome-next' })
  if (mode === 'free') await view.press({ key: 'welcome-next-open', in: 'welcome-next' })
  // Cozy mode's short welcome goes from Oak's greeting straight to the partner
  if (mode !== 'cozy') {
    await view.post({ trainerName: '' }, { in: 'trainer-name' })
    await view.press({ key: 'welcome-next-look', in: 'welcome-look-actions' })
    await view.press({ key: 'welcome-next-difficulty', in: 'welcome-next' })
  }
  expect(await clientIn(view, 'starters')).toBeTruthy()
  return { ...started, view }
}

test("a welcome a mode switch began, a Free save's guest still named on show, stays till a partner is chosen", async ($, on) => {
  const { clock } = await startedWith($, on, { mode: 'free', mon: 'eevee', stats: { eevee: { guest: true, xp: 1000 } } })
  await mount($, 'pokemon', 'Pokémon')
  await run($, 'mode trainer')
  await clock.advance(31000)
  expect(await run($, 'choose eevee')).toBe('Choose your partner: /pokemon choose bulbasaur, charmander, or squirtle.')
  expect(await run($, 'choose squirtle')).toContain('Squirtle is your partner!')
})

test('a partner another session chose ends the welcome here too, so no second partner is chosen', async ($, on) => {
  const { saved, clock, view } = await atStarters($, on, 'trainer')
  // Chosen in another session, as the store has it now
  saved.stats = { bulbasaur: { xp: 125, caught: true } }
  saved.mon = 'bulbasaur'
  await clock.advance(31000)
  expect(nodesOf(await view.drawn()).some((n) => n.type === 'Client' && (n.key ?? propsOf(n).key) === 'starters')).toBe(false)
  expect(await run($, 'choose charmander')).toBe('You chose your partner already. /pokemon box lists your mons.')
  expect(Object.keys(saved.stats)).toEqual(['bulbasaur'])
})

test("the journey begins as the partner is chosen, today's place and its scenery there from the start", async ($, on) => {
  const saved: Record<string, any> = { mode: 'trainer', mon: null, stats: null }
  await startedInTerminal($, on, saved, 3600 * 1000)
  expect(saved.route).toBeUndefined()
  expect(await run($, 'choose bulbasaur')).toContain('Bulbasaur is your partner!')
  expect(saved.route).toMatchObject({ index: 0, day: dayKey(3600 * 1000) })
})

test("Free mode's welcome lists every mon under the starters, a page at a time, and the one clicked, framed, is chosen by its button", async ($, on) => {
  const { saved, view } = await atStarters($, on, 'free')
  expect(await labelsIn(view, 'starters')).toEqual(['Bulbasaur', 'Charmander', 'Squirtle'])
  const drawn = textOf(await view.drawn())
  expect(drawn).toContain('📖 OR ANY MON')
  expect(drawn).toContain('Now choose your partner: one of the three, or any mon below!')
  // Standing still, they name no move they show off
  expect(drawn).not.toContain('✨')
  expect(drawn).toContain('Click a mon to see it here, with its button to choose it.')
  // The first page starts with Bulbasaur, in Pokédex order, and no secret spot waits under the three
  expect(await rowWith(view, 'welcome-any-pick-bulbasaur')).toBe('welcome-any-row-0')
  expect(await rowWith(view, 'starter-secret')).toBeNull()
  const [first, pages] = await pageOf(view)
  expect(first).toBe(1)
  expect(pages).toBeGreaterThan(1)
  // Every mon of the 151 on one page or another, as they turn
  const listed = new Set<string>()
  for (let page = 0; page < pages; page++) {
    for (const node of nodesOf(await view.drawn())) for (const spot of propsOf(node).props?.spots ?? []) if (spot.press.startsWith('welcome-any-pick-')) listed.add(spot.press.slice('welcome-any-pick-'.length))
    await view.press({ key: 'welcome-any-next', in: 'welcome-any-pager' })
  }
  expect([...listed]).toEqual(DEX)
  expect((await pageOf(view))[0]).toBe(1)
  // Back from the first page is the last, Mewtwo's
  await view.press({ key: 'welcome-any-prev', in: 'welcome-any-pager' })
  expect(await pageOf(view)).toEqual([pages, pages])
  await view.post({ press: 'welcome-any-pick-mewtwo' }, { in: await rowWith(view, 'welcome-any-pick-mewtwo') })
  const framed = nodesOf(await view.drawn()).find((n) => propsOf(n).borderColor === 'warning')
  expect(textOf(framed)).toContain('Mewtwo')
  expect(textOf(framed)).toContain('#150 · Psychic')
  expect(await labelsIn(view, 'welcome-any-choose')).toEqual(['✔ Choose Mewtwo'])
  // The pick stays framed as the pages turn
  await view.press({ key: 'welcome-any-next', in: 'welcome-any-pager' })
  expect(await labelsIn(view, 'welcome-any-choose')).toEqual(['✔ Choose Mewtwo'])
  await view.press({ key: 'starter-pick-mewtwo', in: 'welcome-any-choose' })
  expect(saved.mon).toBe('mewtwo')
  expect(saved.mode).toBe('free')
  // A real catch at its first level, as a starter joins, not a guest
  expect(saved.stats.mewtwo).toMatchObject({ xp: 125, caught: true })
  expect(saved.stats.mewtwo.guest).toBeUndefined()
  expect(saved.dex.mewtwo.caught).toEqual(expect.any(Number))
})

test("Trainer mode's welcome keeps the three starters alone, and refuses any other mon", async ($, on) => {
  const { saved, view } = await atStarters($, on, 'trainer')
  const drawn = textOf(await view.drawn())
  expect(drawn).not.toContain('OR ANY MON')
  expect(drawn).toContain('✨ Vine Whip')
  expect(await rowWith(view, 'welcome-any-pick-bulbasaur')).toBeNull()
  expect(await rowWith(view, 'starter-secret')).toBe('starter-secret')
  expect(await run($, 'choose eevee')).toBe('Choose your partner: /pokemon choose bulbasaur, charmander, or squirtle.')
  expect(saved.mon).toBeNull()
})

test("a mon picked in Cozy mode's list is let go once Trainer mode is the way to play, and Trainer shows the three alone", async ($, on) => {
  const { saved, view } = await atStarters($, on, 'cozy')
  await view.post({ press: 'welcome-any-pick-pidgey' }, { in: await rowWith(view, 'welcome-any-pick-pidgey') })
  expect(await labelsIn(view, 'welcome-any-choose')).toEqual(['✔ Choose Pidgey'])
  await run($, 'mode trainer')
  expect(textOf(await view.drawn())).not.toContain('OR ANY MON')
  expect(await run($, 'choose pidgey')).toBe('Choose your partner: /pokemon choose bulbasaur, charmander, or squirtle.')
  // Back in Cozy mode the list has no pick till another click
  await run($, 'mode cozy')
  expect(textOf(await view.drawn())).toContain('Click a mon to see it here, with its button to choose it.')
  expect(await run($, 'choose pidgey')).toContain('Pidgey is your partner!')
  expect(saved.mode).toBe('cozy')
  expect(saved.stats.pidgey).toMatchObject({ xp: 125, caught: true })
})

test('in the terminal Cozy mode takes any mon for /pokemon choose, and its hint says so, in Polish too', async ($, on) => {
  const saved: Record<string, any> = { mode: 'cozy' }
  await startedInTerminal($, on, saved, 0)
  const hint = 'Choose your partner: /pokemon choose bulbasaur, charmander, squirtle, or any mon, like /pokemon choose eevee.'
  expect(await run($, 'pet')).toBe(hint)
  expect(await run($, 'choose missingno')).toBe(hint)
  expect(await run($, 'list')).toContain('mewtwo')
  await run($, 'language pl')
  expect(await run($, 'pet')).toBe('Wybierz partnera: /pokemon choose bulbasaur, charmander, squirtle albo dowolnego mona, np. /pokemon choose eevee.')
  await run($, 'language en')
  expect(await run($, 'choose snorlax')).toContain('Snorlax is your partner!')
  expect(saved.mon).toBe('snorlax')
  expect(saved.stats.snorlax).toMatchObject({ xp: 125, caught: true })
})

test("the welcome's list stays under the draw limit on every page, the biggest mon picked, in Polish", { timeoutMs: 120000 }, async ($, on) => {
  const biggest = DEX.reduce((a, key) => (sizeOf(stillSvg(key, 'default')) > sizeOf(stillSvg(a, 'default')) ? key : a))
  const { view } = await atStarters($, on, 'free', { language: 'pl' })
  const pages = Number(textOf(await view.drawn()).match(/Strona \d+ z (\d+)/)[1])
  // The biggest picked from its own page, then every page turned to with it framed
  while (!(await rowWith(view, 'welcome-any-pick-' + biggest))) await view.press({ key: 'welcome-any-next', in: 'welcome-any-pager' })
  await view.post({ press: 'welcome-any-pick-' + biggest }, { in: await rowWith(view, 'welcome-any-pick-' + biggest) })
  await view.unmount()
  for (const columns of [30, 200]) {
    const pane = await mount($, 'pokemon', 'Pokémon', columns)
    for (let page = 0; page < pages; page++) {
      expect(await labelsIn(pane, 'welcome-any-choose')).toEqual([expect.stringMatching(/^✔ Wybierz /)])
      expect(sizeOf(await pane.drawn())).toBeLessThan(LIMIT - MARGIN)
      await pane.press({ key: 'welcome-any-next', in: 'welcome-any-pager' })
    }
    await pane.unmount()
  }
})
