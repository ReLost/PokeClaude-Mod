import { test, expect, mock } from '../tests/kit.ts'

// Records the columns each open of the Pokémon pane asks for
function recordOpens(on) {
  const columns: (number | undefined)[] = []
  on('ui.open', { id: 'pokemon' }, ($, e) => {
    columns.push(e.columns)
    return { value: { isPlaced: true } }
  })
  on('ui.close', () => ({ value: undefined }))
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('command.register', () => ({ value: undefined }))
  return columns
}

const width = ($, args: string) => $.command.run({ command: 'pokemon', args })

test('width sets, shows, and resets the pane columns', async ($, on) => {
  const saved: unknown[] = []
  on('store.set', { key: 'paneWidth' }, ($, e, next) => (saved.push(e.value), next(e)))
  on('store.delete', { key: 'paneWidth' }, ($, e, next) => (saved.push('deleted'), next(e)))
  mock.store(on)
  mock.clock(on)
  const opened = recordOpens(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const auto = opened.at(-1)
  expect((await width($, 'width')).text).toContain(auto + ' columns (auto)')

  expect((await width($, 'width 60')).text).toBe('Pane width set to 60 columns.')
  expect(opened.at(-1)).toBe(60)
  expect((await width($, 'width')).text).toContain('Pane width: 60 columns')

  expect((await width($, 'width wide')).text).toContain('whole number')

  expect((await width($, 'width auto')).text).toBe('Pane width set to ' + auto + ' columns (auto).')
  expect(opened.at(-1)).toBe(auto)
  expect(saved).toEqual([60, 'deleted'])
})

test('width never goes below the sprite and survives a new session', async ($, on) => {
  mock.store(on, { paneWidth: 55 })
  mock.clock(on)
  const opened = recordOpens(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  expect(opened[0]).toBe(55)

  const text = (await width($, 'width 1')).text
  const set = Number(/set to (\d+) columns/.exec(text)?.[1])
  expect(set).toBeGreaterThan(1)
  expect(opened.at(-1)).toBe(set)
})
