// What the desktop's tests share, hooks/desktop.test.ts and hooks/oak.test.ts: the session
// they start and the panes they mount. Split in two files so the runner runs them side by side.
import { mock } from './kit.ts'
import { nodesOf, propsOf } from './helpers.ts'

export const STATS = {
  haunter: { xp: 21333, food: { value: 90, at: 0 }, happiness: { value: 50, at: 0 } },
}

// A session showing Haunter on the desktop, with env as its environment, surfaces the ones
// drawing as it starts, and its clock at now, 0 unless said. saved is the store, opened the
// panes opened, files what was written, ran the commands run, closed the panes closed, and
// focused the ones opened asking to come to the front.
export async function startedWith($, on, extra: Record<string, unknown> = {}, env: Record<string, string> = {}, { surfaces = ['terminal', 'desktop'], now = 0, buttonsTip = false } = {}) {
  // Oak's word of Settings' Buttons section told already, as a pane full of buttons would bring it,
  // beside what the test has told, unless it asks for the tip
  const told = Array.isArray(extra.loreTold) ? extra.loreTold : []
  const saved: Record<string, any> = { mon: 'haunter', stats: structuredClone(STATS), ...extra, loreTold: [...(buttonsTip ? [] : ['buttons']), ...told] }
  const files: Record<string, string> = {}
  const ran: string[][] = []
  const toasts: string[] = []
  const opened: string[] = []
  // Each tab's title as opened, in the language of the moment
  const titles: string[] = []
  const closed: string[] = []
  const focused: string[] = []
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
  on('env.get', ($, e) => ({ value: env[e.name] }))
  on('process.run', ($, e) => {
    ran.push([...e.argv])
    return { value: { exitCode: 0, stdout: e.argv[0] === 'uname' ? 'Linux\n' : '', stderr: '' } }
  })
  on('fs.write', ($, e) => {
    files[e.path.replaceAll('\\', '/')] = e.text
    return { value: undefined }
  })
  // Of all the folders only the photos' is there, once something is written in it, so nothing
  // written is read back
  on('fs.exists', ($, e) => ({ value: e.path.endsWith('pokemon-photos') && Object.keys(files).some((path) => path.startsWith(e.path.replaceAll('\\', '/') + '/')) }))
  on('session.start', () => ({ cwd: '/' }))
  on('session.surfaces', () => ({ value: surfaces }))
  on('command.register', () => ({ value: undefined }))
  on('ui.open', ($, e) => {
    opened.push(e.id)
    // Its words, without the no-break spaces that widen a tab
    titles.push(e.title.trim())
    if (e.focus) focused.push(e.id)
    return { value: { isPlaced: true } }
  })
  on('ui.close', ($, e) => {
    closed.push(e.id)
    return { value: undefined }
  })
  on('ui.toast', ($, e) => {
    // A toast of several, as the mod groups a burst, counts as each of them
    toasts.push(...e.text.split('\n'))
    return { value: undefined }
  })
  on('ui.log', () => ({ value: undefined }))
  on('ui.blit', () => ({ value: {} }))
  on('turn.complete', () => ({ text: '' }))
  on('agent.list', () => ({ value: [] }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  return { saved, toasts, opened, titles, closed, focused, clock, files, ran }
}

// A pane bodyColumns wide, 53 unless said, wide enough for the top row's names at 110
export const mount = ($, requestId: string, title: string, bodyColumns = 53) =>
  $.ui.mount({
    plugin: 'pokeclaude-mod',
    surface: 'desktop',
    component: 'Pane',
    requestId,
    props: { title, isFocused: false, bodyColumns, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} },
  })

export function textOf(tree) {
  const texts: string[] = []
  const walk = (node) => {
    if (typeof node === 'string') return texts.push(node)
    if (!node || typeof node !== 'object') return
    // A Client's own words, as the Today strip's line hands them to strip-client.js
    if (node.type === 'Client' && typeof node.props?.props?.text === 'string') texts.push(node.props.props.text)
    for (const child of node.children ?? node.props?.children ?? []) walk(child)
  }
  walk(tree)
  return texts.join('\n')
}
export const clientIn = async (view, key: string) => propsOf(nodesOf(await view.drawn()).find((n) => n.type === 'Client' && (n.key ?? propsOf(n).key) === key))
