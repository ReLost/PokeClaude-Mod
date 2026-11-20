import { test, expect } from '../tests/kit.ts'
import { MINUTE, run, working } from '../tests/helpers.ts'
import { mergedDexEntry } from './dex.js'
import { storyOf } from './stories.js'
import { dexEntryLines } from './texts.js'

const WHERE = { cwd: 'C:\\Projects\\my-app', prompt: 'Make it 40 mons a page :)' }

test('a special mon\'s story says why it came, in which project, and the prompt last sent', () => {
  expect(storyOf('snorlax', { ...WHERE, percent: 96 })).toBe('Came to sleep in the way with the context 96% full, in my-app, as you asked: "Make it 40 mons a page :)"')
  expect(storyOf('porygon', { tool: 'skill:translate' })).toBe('Came when Claude first used the skill translate')
  expect(storyOf('porygon', { tool: 'mcp__github__search' })).toBe('Came when Claude first used the MCP tool search (github)')
  expect(storyOf('abra', { thoughtMs: 100 * 1000 })).toBe('Came after Claude thought for 1 min 40 s')
  expect(storyOf('dratini', { cleanMs: 125 * MINUTE })).toBe('Came after 2 h 5 min of work with no failed call')
  expect(storyOf('kabuto', { ...WHERE, prompt: '', file: 'C:\\Projects\\my-app\\src\\Old.ts', fileAt: new Date(2023, 4, 12).getTime() })).toBe(
    'Dug up from src/Old.ts, untouched since 2023-05-12, in my-app',
  )
  expect(storyOf('aerodactyl', { file: '/elsewhere/deep/lib/old.c', fileAt: 0 })).toMatch(/^Dug up from lib\/old\.c, /)
  expect(storyOf('ditto', { disguise: 'pidgey' })).toBe('Hid as a wild Pidgey until it was found out')
  expect(storyOf('moltres', {})).toBe('Came in a heat wave')
  expect(storyOf('articuno', {})).toBe('Came in the calm after deep focus')
  expect(storyOf('pidgey', WHERE)).toBe(null)
})

test('a long prompt is cut to its first words, on one line', () => {
  const story = storyOf('mewtwo', { prompt: 'Ok, one more idea:\nthe mons caught for a reason could tell it in the Box as well' })
  expect(story).toBe('Came as the last one left, as you asked: "Ok, one more idea: the mons caught for a reason could tell…"')
})

test('the Pokédex keeps the story of the first catch, and its entry tells it', () => {
  const first = mergedDexEntry({ seen: 1 }, { caught: 2, story: 'Came on answered turn 1000' })
  const again = mergedDexEntry(first, { caught: 3, story: 'Came on answered turn 2000' })
  expect(again.story).toBe('Came on answered turn 1000')
  expect(dexEntryLines({ mew: again }, 'mew')).toContain('Came on answered turn 1000')
  expect(mergedDexEntry({ seen: 1 }, { caught: 2 }).story).toBeUndefined()
})

test('a Porygon brought by a new skill keeps, once caught, the skill, the project, and the prompt', async ($, hooks) => {
  const saved: Record<string, any> = { wildCaught: 1, journal: [] }
  const { toasts, clock, read } = await working($, hooks, saved)
  await $.turn.start({ text: 'Add a Czech locale', turnId: 't2' })
  await $.tool.call({ tool: 'Skill', skill: 'translate' })
  await read()
  await clock.advance(MINUTE)
  expect(toasts.some((t) => t.startsWith('A wild Porygon'))).toBe(true)
  for (let k = 0; k < 10 && !toasts.some((t) => t.startsWith('Wild Porygon is worn out')); k++) {
    await read()
    await clock.advance(9000)
  }
  await run($, 'catch')
  await clock.advance(6000)
  const story = 'Came when Claude first used the skill translate, in work, as you asked: "Add a Czech locale"'
  expect(saved.dex.porygon.story).toBe(story)
  expect(saved.journal.some((entry) => String(entry.text ?? entry).includes(story))).toBe(true)
})
