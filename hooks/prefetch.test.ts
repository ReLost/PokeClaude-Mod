import { test, expect, mock } from '../tests/kit.ts'
import { GIF } from '../tests/helpers.ts'
import { BABIES } from './evolutions.js'
import { PREFETCH_DELAY_MS } from './play/fetching.js'

const NOON = new Date(2026, 9, 27, 12, 0).getTime()
const full = () => ({ food: { value: 90, at: NOON }, happiness: { value: 90, at: NOON } })
// Every mon past gen 1 an evolution or an Egg can need
const GEN2 = ['crobat', 'blissey', 'espeon', 'umbreon', 'togetic', ...BABIES]

// GitHub and PokéAPI as /pokemon new reads them, every gen 2 mon there while online is
// true, and every request answered 503 once it's false. Hands back the URLs asked.
function serve(on, net = { online: true }) {
  const asked: string[] = []
  on('http.fetch', ($, e) => {
    asked.push(e.url)
    const reply = (code: number, body: unknown) => ({ value: { status: code, ok: code < 300, headers: {}, text: JSON.stringify(body) } })
    if (!net.online) return reply(503, {})
    if (e.url.startsWith('https://pokeapi.co/')) return reply(200, { types: [{ type: { name: 'normal' } }] })
    const [, name] = e.url.match(/media\/gen2\/([^/]+)\//) ?? []
    return GEN2.includes(name) ? reply(200, { content: GIF, encoding: 'base64' }) : reply(404, {})
  })
  return asked
}

// The mons asked of GitHub, in the order first asked
const monsAsked = (asked: string[]) => [...new Set(asked.flatMap((url) => url.match(/api\.github\.com\/.*\/gen\d\/([^/]+)\//)?.[1] ?? []))]

// A session over the store saved, at noon
async function startedWith($, on, saved: Record<string, any>) {
  const toasts: string[] = []
  const clock = mock.clock(on, { now: NOON })
  on('store.get', ($, e) => ({ value: saved[e.key] }))
  on('store.set', ($, e) => {
    saved[e.key] = structuredClone(e.value)
    return { value: undefined }
  })
  on('store.keys', () => ({ value: Object.keys(saved) }))
  on('store.delete', ($, e) => {
    delete saved[e.key]
    return { value: undefined }
  })
  on('env.get', () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/' }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('command.register', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.toast', ($, e) => {
    toasts.push(...e.text.split('\n'))
    return { value: undefined }
  })
  on('ui.log', () => ({ value: undefined }))
  on('ui.blit', () => ({ value: {} }))
  on('turn.complete', () => ({ text: '' }))
  on('agent.list', () => ({ value: [] }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  // The clock moved on a few seconds at a time, so each answer comes in before the next pause
  const wait = async (ms: number) => {
    for (let gone = 0; gone < ms; gone += 5000) await clock.advance(Math.min(5000, ms - gone))
  }
  return { toasts, wait }
}

const answer = ($) => $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 30000, isAborted: false, reason: 'answer' })

test('a minute into a session, the gen 2 mons the box can still become are fetched one at a time, with no toast', { timeoutMs: 90000 }, async ($, on) => {
  const asked = serve(on)
  const saved: Record<string, any> = { mon: 'zubat', stats: { zubat: { xp: 10 ** 3, ...full() }, eevee: { xp: 10 ** 3, ...full() }, pidgey: { xp: 10 ** 3, ...full() } } }
  const { toasts, wait } = await startedWith($, on, saved)
  await wait(PREFETCH_DELAY_MS - 5000)
  expect(monsAsked(asked)).toEqual([])
  await wait(6000)
  expect(monsAsked(asked)).toEqual(['crobat'])
  await wait(3 * 60 * 1000)
  // Zubat's Crobat two steps on, Eevee's Espeon and Umbreon, then the babies an Egg holds
  expect(monsAsked(asked)).toEqual(['crobat', 'espeon', 'umbreon', ...BABIES])
  for (const mon of ['crobat', 'espeon', 'umbreon', ...BABIES]) expect(saved['custom:' + mon]?.sprite).toBeDefined()
  expect(saved['custom:blissey']).toBeUndefined()
  expect(toasts.filter((text) => /fetch|GitHub/.test(text))).toEqual([])
})

test('nothing is fetched ahead while the store is past its room for fetched mons', { timeoutMs: 60000 }, async ($, on) => {
  const asked = serve(on)
  const saved: Record<string, any> = { mon: 'golbat', stats: { golbat: { xp: 25 ** 3, ...full() } }, filler: 'x'.repeat(3.2 * 1024 * 1024) }
  const { wait } = await startedWith($, on, saved)
  await wait(PREFETCH_DELAY_MS + 60000)
  expect(asked).toEqual([])
  expect(saved['custom:crobat']).toBeUndefined()
})

test('fetching ahead stops at the first failure, with no toast', { timeoutMs: 60000 }, async ($, on) => {
  const asked = serve(on, { online: false })
  const saved: Record<string, any> = { mon: 'golbat', stats: { golbat: { xp: 25 ** 3, ...full() }, eevee: { xp: 10 ** 3, ...full() } } }
  const { toasts, wait } = await startedWith($, on, saved)
  await wait(PREFETCH_DELAY_MS + 60000)
  // Crobat's first GIF, and nothing after
  expect(asked.length).toBe(1)
  expect(monsAsked(asked)).toEqual(['crobat'])
  expect(toasts.filter((text) => /fetch|GitHub/.test(text))).toEqual([])
})

test('a gen 2 evolution fetched ahead plays out offline', { timeoutMs: 60000 }, async ($, on) => {
  const net = { online: true }
  serve(on, net)
  const saved: Record<string, any> = { mon: 'golbat', stats: { golbat: { xp: 23 ** 3 - 1, friendship: 220, ...full() } } }
  const { toasts, wait } = await startedWith($, on, saved)
  await wait(PREFETCH_DELAY_MS + 5000)
  expect(saved['custom:crobat']?.sprite).toBeDefined()
  net.online = false
  await answer($)
  await wait(20000)
  expect(toasts).toContain('Congratulations! Your Golbat evolved into Crobat!')
  expect(saved.mon).toBe('crobat')
})
