// What the buddy's tests share, hooks/buddy.test.ts and hooks/buddygames.test.ts: the session
// they start, the pane they mount, and the figures drawn in it. Split in two files so the runner
// runs them side by side.
import { mock } from './kit.ts'
import { nodesOf } from './helpers.ts'

export const STATS = {
  haunter: { xp: 21333, food: { value: 90, at: 0 }, happiness: { value: 90, at: 0 } },
  dratini: { xp: 3375, food: { value: 30, at: 0 }, happiness: { value: 30, at: 0 }, parked: true },
  rattata: { xp: 125, caught: true, parked: true },
  onix: { xp: 27000, food: { value: 60, at: 0 }, happiness: { value: 60, at: 0 }, parked: true },
}

// A session showing Haunter, with Dratini, Rattata, and Onix at Lv. 30 in the box, answering
// the engine the way a placed pane does. saved is the store, as every session shares it. A
// buddy given as buddy is saved as a session from before more than one could be.
export async function startedWith($, on, extra: Record<string, unknown> = {}, now = 0) {
  const saved: Record<string, any> = { mon: 'haunter', stats: structuredClone(STATS), ...extra }
  const blits: any[] = []
  const toasts: string[] = []
  const clock = mock.clock(on, { now })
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
    // A toast of several, as the mod groups a burst, counts as each of them
    toasts.push(...e.text.split('\n'))
    return { value: undefined }
  })
  on('ui.log', () => ({ value: undefined }))
  on('ui.blit', ($, e) => {
    blits.push(e)
    return { value: {} }
  })
  on('turn.complete', () => ({ text: '' }))
  on('agent.list', () => ({ value: [] }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  return { saved, blits, clock, toasts }
}

export const pane = ($, surface: 'desktop' | 'terminal', bodyRows = 60, bodyColumns = 53) =>
  $.ui.mount({
    plugin: 'pokeclaude-mod',
    surface,
    component: 'Pane',
    requestId: 'pokemon',
    props: { title: 'Pokémon', isFocused: false, bodyColumns, placement: 'dock', scroll: { offset: 0, bodyRows }, view: {} },
  })

// The alt of each Svg drawn now, the mon's first and the buddy's second
// The scene's figures, Professor Oak under it left out
export const altsOf = async (view) => nodesOf(await view.drawn()).filter((n) => n.type === 'Svg').map((n) => (n.props ?? n).alt).filter((alt) => alt !== 'Professor Oak')
