import { test, expect, mock } from '../tests/kit.ts'

const STATS = { haunter: { xp: 21333, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } } }
// The check mark of a test run that passed, on the dark theme
const CHECK = 'fill="#8ef07a"'

// A session showing Haunter on the desktop, whose Bash calls work unless they say FAIL, and
// print what follows a # in the command
async function startedWith($, on) {
  const saved: Record<string, any> = { mon: 'haunter', wander: false, bugs: false, stats: structuredClone(STATS) }
  const toasts: string[] = []
  const clock = mock.clock(on, { now: 0 })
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
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 1000, tokens: 100, percent: 10 }, rateLimits: [] } }))
  on('command.register', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.toast', ($, e) => {
    // A toast of several, as the mod groups a burst, counts as each of them
    toasts.push(...e.text.split('\n'))
    return { value: undefined }
  })
  on('ui.log', () => ({ value: undefined }))
  on('ui.blit', () => ({ value: {} }))
  on('turn.complete', () => ({ text: '' }))
  on('agent.list', () => ({ value: [] }))
  on('tool.call', { tool: 'Bash' }, (_, e) =>
    String(e.command).includes('FAIL')
      ? { isError: true as const, result: 'Exit code 1', text: 'Exit code 1' }
      : { result: { stdout: String(e.command).split('#')[1] ?? 'ok', stderr: '', interrupted: false } },
  )
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  return { saved, toasts, clock }
}

async function mounted($) {
  const view = await $.ui.mount({
    plugin: 'pokeclaude-mod',
    surface: 'desktop',
    component: 'Pane',
    requestId: 'pokemon',
    props: { title: 'Pokémon', isFocused: false, bodyColumns: 53, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} },
  })
  const find = (node) => {
    if (!node || typeof node !== 'object') return null
    if (node.type === 'Svg') return (node.props ?? node).source
    for (const child of node.children ?? node.props?.children ?? []) {
      const found = find(child)
      if (found) return found
    }
    return null
  }
  return async () => find(await view.drawn())
}

const answer = ($) => $.turn.complete({ turnId: 't', answer: 'ok', durationMs: 1000, isAborted: false, reason: 'answer' })
const bash = ($, command: string) => $.tool.call({ tool: 'Bash', command })

test('a test run that passes puts a check mark in the bubble for a moment', { timeoutMs: 30000 }, async ($, on) => {
  const { clock } = await startedWith($, on)
  const svg = await mounted($)
  await bash($, 'bun test hooks/egg.test.ts')
  await clock.advance(200)
  expect(await svg()).toContain(CHECK)
  await clock.advance(3000)
  expect(await svg()).not.toContain(CHECK)
})

test('a run of failed calls puts a warm heart in the bubble, and the first that works after it a check mark', { timeoutMs: 30000 }, async ($, on) => {
  const { clock } = await startedWith($, on)
  const svg = await mounted($)
  const HEART = 'fill="#ffa040"'
  for (const command of ['make FAIL', 'make FAIL']) await bash($, command)
  await clock.advance(200)
  expect(await svg()).not.toContain(HEART)
  await bash($, 'make FAIL')
  await clock.advance(200)
  expect(await svg()).toContain(HEART)
  await bash($, 'ls')
  await clock.advance(200)
  expect(await svg()).not.toContain(HEART)
  expect(await svg()).toContain(CHECK)
})

test('a commit or a push that works cheers too, and a failed one or another git command does not', { timeoutMs: 30000 }, async ($, on) => {
  const { clock } = await startedWith($, on)
  const svg = await mounted($)
  for (const command of ['git status', 'git log --oneline', 'git commit -m "FAIL nothing to commit"', 'git merge feature # FAIL CONFLICT']) {
    await bash($, command)
    await clock.advance(200)
    expect(await svg()).not.toContain(CHECK)
  }
  for (const command of ['git commit -m "Add the garden"', 'git push origin main', 'git -C ~/mod commit -am "Fix"']) {
    await bash($, command)
    await clock.advance(200)
    expect(await svg()).toContain(CHECK)
    await clock.advance(3000)
  }
})

test('only a test runner that passes cheers, not a failing run or another command', { timeoutMs: 30000 }, async ($, on) => {
  const { clock } = await startedWith($, on)
  const svg = await mounted($)
  const failing = [
    'npm test -- FAIL',
    'ls -la',
    'test -f README.md',
    // Piped on, a run that failed still works, and only its output tells
    'claude plugin test 2>&1 | tail -4 # 2 pass\n 1 fail',
    'pytest | tail -1 # === 1 failed, 4 passed in 0.12s ===',
    'dotnet test | tail -2 # Failed!  - Failed:     1, Passed:    40',
  ]
  for (const command of failing) {
    await bash($, command)
    await clock.advance(200)
    expect(await svg()).not.toContain(CHECK)
  }
  const passing = ['python -m pytest -q', 'dotnet test', 'npm run test:unit', 'claude plugin test | tail -3 # 316 pass\n 0 fail', 'jest # Tests: 0 failed, 12 passed']
  for (const command of passing) {
    await bash($, command)
    await clock.advance(200)
    expect(await svg()).toContain(CHECK)
    await clock.advance(3000)
  }
})

test('the end of a turn toasts what the Trainer Card unlocked since the last one', async ($, on) => {
  const { saved, toasts } = await startedWith($, on)
  // The first time it only notes what's there, like Haunter's Evolution Ribbon
  await answer($)
  expect(saved.unlocked).toContain('Evolution Ribbon')
  // What was unlocked stays noted, so one lost and earned again pays nothing twice
  saved.unlocked = [...saved.unlocked, 'Veteran Ribbon']
  expect(toasts.filter((t) => t.startsWith('Unlocked'))).toEqual([])
  saved.dex = { pidgey: { seen: 1, caught: 1 } }
  await answer($)
  const unlocked = toasts.filter((t) => t.startsWith('Unlocked'))
  expect(unlocked).toHaveLength(1)
  expect(unlocked[0]).toContain('First Catch Ribbon')
  expect(unlocked[0]).toContain('Bronze Normal Medal')
  expect(unlocked[0]).toContain('Bronze Flying Medal')
  expect(unlocked[0]).not.toContain('Evolution')
  expect(saved.unlocked).toContain('Veteran Ribbon')
  // Nothing new, nothing said
  await answer($)
  expect(toasts.filter((t) => t.startsWith('Unlocked'))).toHaveLength(1)
})
