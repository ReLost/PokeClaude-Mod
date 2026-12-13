// A job's roles as its tab and its command show them, as the garden's three, the incubator's two, and
// the readers' and the couriers' one have them: each role's view, the helper at it in words, its register, its frame on the desktop,
// its presses, and its command. A board gives a job's own: its press prefix, each role's core and
// words, the job's words, its register's sorts and knacks, and its view, mode, and pick.
import { buttonsClient, FRAME_GOLD, FRAME_GREY, radioButtons } from '../clients.js'
import { t } from '../i18n.js'
import { nameOf } from '../records.js'
import { S } from '../state.js'
import { awayOf, dots, helperLabel, JOB_MODES, kindsFound, modeOf, pickedOf, registerOf, registerRows, registerText, sortedBy, strengthBar } from './jobs.js'

// A role as its tab shows it: how its helpers are picked, the one picked, one away, the one working,
// every mon that may help with its strength and whether it rests, its register, and whether it waits
export function roleView({ job, core, state, role, helping, working, waiting = false }) {
  return {
    role,
    waiting,
    mode: modeOf(state),
    picked: pickedOf(job, core, state),
    away: awayOf(job, core, state),
    working,
    helpers: helping.map((name) => ({ name, strength: core.strengthOf(state, name, S.nowMs), resting: core.isResting(state, name, S.nowMs) })),
    register: registerOf(core, state, helping, working),
  }
}

// A role's sign, name, and what it does; and what could help in it
export const roleHead = (board, role) => board.roles[role].icon + ' ' + t(board.roles[role].name) + ' · ' + t(board.roles[role].does)
export const couldHelp = (board, role) => t(board.roles[role].could)

// The helper working in a role with its strength as a short bar, the one picked resting or away, one
// to step in, or every one resting
export function roleLine(board, view) {
  const { words } = board
  const helper = view.helpers.find((h) => h.name === view.picked)
  if (view.waiting && view.helpers.length > 0) return '⏸️ ' + t(board.roles[view.role].waiting ?? words.waiting)
  if (view.away) return '🚶 ' + t(words.away, { name: nameOf(view.away) })
  if (!helper && (view.mode !== 'auto' || view.helpers.length === 0)) return null
  const rested = view.helpers.some((h) => !h.resting)
  if (!helper || (helper.resting && view.mode === 'auto' && rested)) return rested ? '🔄 ' + t(words.stepsIn) : '😴 ' + t('Every helper is resting; the first one rested steps in.')
  if (helper.resting) return '😴 ' + t(words.resting, { name: nameOf(helper.name) })
  return board.roles[view.role].icon + ' ' + t(board.roles[view.role].acts, { name: nameOf(helper.name), bar: strengthBar(helper.strength) })
}

// A role's register in words: its head, what its marks mean, and each kind with its rank, what it
// does now, and its gifts as dots; and how many kinds are still to find
const kindsOf = (board, role) => Object.keys(board.cores[role].kinds).length
export const registerFull = (board, view) => kindsFound(view.register) === kindsOf(board, view.role)
export const registerHead = (board, view) => t(board.roles[view.role].register, { n: kindsFound(view.register), all: kindsOf(board, view.role) }) + (registerFull(board, view) ? ' ✓' : '')
const doing = (board, entry, icon) => (entry.working ? ' ' + icon : entry.resting ? ' 😴' : entry.away ? ' · ' + t(board.words.awayShort) : '')
function registerParts(board, view, by) {
  const words = board.roles[view.role]
  const missing = kindsOf(board, view.role) - kindsFound(view.register)
  return {
    marks: t(words.marks),
    entries: sortedBy(view.register, by, board.knackOrder).map((entry) => ({
      working: entry.working,
      lines: [
        nameOf(entry.name) + ' · ' + t(entry.rank) + doing(board, entry, words.icon),
        '   ' + words.powerMark + ' ' + dots(entry.gifts.power) + '  ' + words.staminaMark + ' ' + dots(entry.gifts.stamina) + '  😴 ' + dots(entry.gifts.rest) + '  🎯 ' + board.knackOf(entry, view.role),
      ],
    })),
    missing: missing > 1 ? ['❔ ' + t(words.missing, { n: missing })] : missing === 1 ? ['❔ ' + t(words.missingOne)] : [],
  }
}
export const registerLines = (board, view, by = 'dex') => registerText(registerParts(board, view, by))

// The presses of a board's tab, each its prefix's: a role's helpers picked so, one picked, its
// register folded, or sorted
export const pressesOf = (board) => ({ mode: board.prefix + '-mode:', help: board.prefix + '-help:', fold: board.prefix + '-register-fold:', sort: board.prefix + '-register-sort:' })
export const isRolePress = (board, key) => Object.values(pressesOf(board)).some((press) => key.startsWith(press))
// A press as { what, role, value }, or null for another's
export function rolePress(board, key) {
  const found = Object.entries(pressesOf(board)).find(([, press]) => key.startsWith(press))
  if (!found) return null
  const [role, value = ''] = key.slice(found[1].length).split(':')
  return { what: found[0], role, value }
}

// A role in a frame of its own: what it does, its helpers picked so with radio buttons, by hand each
// one that may help, the one working now, or what could help; and its register in a frame of its own
// within, folded under its head as ui.open says, sorted as ui.sort, the one working framed in it,
// that frame gold once every kind is in it; under it, ui.more, the job's own
const MODE_LABELS = { auto: '🔄 Take turns by themselves', manual: '✋ Picked by hand', none: '🚫 No helper' }
const SORT_LABELS = { dex: '📖 Pokédex', rest: '😴 Rest', knack: '🎯 Favorite', rank: '🏅 Rank' }
export function roleSection(elements, board, view, ui) {
  const { Box, Text } = elements
  const { role } = view
  const press = pressesOf(board)
  const id = (what) => board.prefix + '-' + what + '-' + role
  const modes = JOB_MODES.map((mode) => ({ key: press.mode + role + ':' + mode, label: t(MODE_LABELS[mode]) }))
  const picks = view.helpers.map((helper) => ({ key: press.help + role + ':' + helper.name, label: helperLabel(helper) }))
  const now = roleLine(board, view)
  const fold = buttonsClient(elements, id('register-fold'), [{ key: press.fold + role, label: (ui.open ? '▾ ' : '▸ ') + registerHead(board, view), plain: true, bold: true }])
  const labels = { ...SORT_LABELS, ...board.roles[role].sorts }
  const sorts = board.sorts.map((by) => ({ key: press.sort + role + ':' + by, label: t(labels[by]) }))
  const register = ui.open ? [Text({ dimColor: true, children: [t('Sort by:')] }), buttonsClient(elements, id('register-sort'), radioButtons(sorts, press.sort + role + ':' + ui.sort)), ...registerRows(elements, registerParts(board, view, ui.sort))] : []
  return Box({
    flexDirection: 'column',
    borderStyle: 'round',
    borderColor: FRAME_GREY,
    paddingX: 1,
    children: [
      Text({ bold: true, children: [roleHead(board, role)] }),
      view.helpers.length > 0 ? buttonsClient(elements, id('mode'), radioButtons(modes, press.mode + role + ':' + view.mode)) : Text({ dimColor: true, children: [couldHelp(board, role)] }),
      ...(view.mode === 'manual' && view.helpers.length > 0 ? [buttonsClient(elements, id('help'), radioButtons(picks, press.help + role + ':' + (view.picked ?? '')))] : []),
      ...(now ? [Text({ children: [now] })] : []),
      ...(view.register.length > 0 ? [Box({ flexDirection: 'column', borderStyle: 'round', borderColor: registerFull(board, view) ? FRAME_GOLD : FRAME_GREY, paddingX: 1, children: [fold, ...register] })] : []),
      ...(ui.more ?? []),
    ],
  })
}

// A role in words: what it does, the one at it, picked by hand and away, or every one resting, and
// how its helpers are picked, or what could help
const modeWords = (board, role, mode) => t(board.words.modes[mode], { role })
export const roleWords = (board, view) => [roleHead(board, view.role), roleLine(board, view), view.helpers.length > 0 ? modeWords(board, view.role, view.mode) : couldHelp(board, view.role)].filter(Boolean)

// A role's command, asked of it lowercased, and the mon as typed, with what it does to the role:
// its view, its helpers picked so, and one picked; its register sorted as asked, its helpers picked
// so, one picked, or what it does
export async function roleCommand(board, role, { asked, typed }, acts) {
  if (asked === 'list' || asked.startsWith('list ')) {
    const by = asked.slice('list'.length).trim() || 'dex'
    if (!board.sorts.includes(by)) return { text: t('The register sorts by {sorts}.', { sorts: board.sorts.join(', ') }) }
    const view = await acts.view()
    return { text: [registerHead(board, view), ...registerLines(board, view, by)].join('\n') }
  }
  if (JOB_MODES.includes(asked)) {
    await acts.setMode(asked)
    const view = await acts.view()
    if (asked !== 'none' && view.helpers.length === 0) return { text: couldHelp(board, role) }
    if (asked === 'manual' && view.picked) return { text: t(board.words.keeps, { name: nameOf(view.picked) }) }
    return { text: modeWords(board, role, view.mode) }
  }
  if (asked) {
    if (!(await acts.pick(asked))) return { text: t(board.words.cannot, { mon: typed }) }
    return { text: t(board.words.helps, { name: nameOf(asked) }) }
  }
  return { text: roleWords(board, await acts.view()).join('\n') }
}
